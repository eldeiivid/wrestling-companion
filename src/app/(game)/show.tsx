import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
} from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import {
  History,
  List as ListIcon,
  Grid as GridIcon,
} from "lucide-react-native";
import { supabase } from "../../lib/supabase";
import { bookingService, BookingSegment } from "../../services/bookingService";
import { gameService, SaveRosterItem } from "../../services/gameService";
import BookingCart from "../../components/show/BookingCart";
import ShowResults from "../../components/show/ShowResults";
import MatchHistoryModal from "../../components/show/MatchHistoryModal";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function ShowScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  // Estado para el brandColor dinámico
  const [brandColor, setBrandColor] = useState<string>(
    (params.brandColor as string) || DEFAULT_BRAND_COLOR,
  );

  const [loading, setLoading] = useState(true);

  // Fases del Show: 'BOOKING' (Cartelera) vs 'RESULTS' (Resultados/Estrellas)
  const [phase, setPhase] = useState<"BOOKING" | "RESULTS">("BOOKING");

  // Estado para la vista de tarjetas: 'LIST' o 'GRID'
  const [viewMode, setViewMode] = useState<"LIST" | "GRID">("LIST");

  // Estado para abrir/cerrar el Modal de Historial
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Datos principales
  const [currentWeek, setCurrentWeek] = useState(1);
  const [season, setSeason] = useState(1);
  const [enableFinances, setEnableFinances] = useState(false);
  const [currentBudget, setCurrentBudget] = useState(0);

  const [roster, setRoster] = useState<SaveRosterItem[]>([]);
  const [rivalries, setRivalries] = useState<any[]>([]);
  const [segments, setSegments] = useState<BookingSegment[]>([]);

  // Cargar información completa
  const loadShowData = useCallback(async () => {
    if (!saveId) {
      return;
    }

    try {
      setLoading(true);

      // 1. Cargar la partida uniendo la relación con `brands` para obtener el color
      const { data: saveFile, error: saveError } = await supabase
        .from("save_files")
        .select(
          `
          current_week, 
          season, 
          enable_finances, 
          current_budget,
          brands (
            primary_color
          )
        `,
        )
        .eq("id", saveId)
        .single();

      if (saveError) {
        throw saveError;
      }

      // Resolver color de la marca desde la BD
      const brandObj = Array.isArray(saveFile?.brands)
        ? saveFile.brands[0]
        : saveFile?.brands;

      const dbBrandColor = brandObj?.primary_color;
      const finalBrandColor =
        dbBrandColor || (params.brandColor as string) || DEFAULT_BRAND_COLOR;

      setBrandColor(finalBrandColor);

      const week = saveFile.current_week || 1;
      setCurrentWeek(week);
      setSeason(saveFile.season || 1);
      setEnableFinances(!!saveFile.enable_finances);
      setCurrentBudget(Number(saveFile.current_budget || 0));

      // 2. Cargar rivalidades activas
      const { data: rivalriesData, error: rivError } = await supabase
        .from("rivalries")
        .select(
          `
          id,
          type,
          level,
          is_active,
          participants:rivalry_participants (
            id,
            roster_id,
            side,
            roster:roster_id (
              id,
              wrestlers ( id, name )
            )
          )
        `,
        )
        .eq("save_file_id", saveId)
        .eq("is_active", true);

      setRivalries(rivalriesData || []);

      // 3. Cargar Roster y Segmentos de la semana
      const [rosterData, weekSegments] = await Promise.all([
        gameService.getSaveRoster(saveId),
        bookingService.getWeekSegments(saveId, week),
      ]);

      setRoster(rosterData.filter((r) => r.status === "active"));
      setSegments(weekSegments);
    } catch (error: any) {
      Alert.alert("Error", "No se pudo cargar la información del show.");
    } finally {
      setLoading(false);
    }
  }, [saveId, params.brandColor]);

  useFocusEffect(
    useCallback(() => {
      loadShowData();
    }, [loadShowData]),
  );

  const handleOpenCreateSegment = () => {
    router.push({
      pathname: "/(game)/create-segment" as any,
      params: { saveId, currentWeek, brandColor },
    });
  };

  const handleEditSegment = (segment: BookingSegment) => {
    router.push({
      pathname: "/(game)/create-segment" as any,
      params: { saveId, currentWeek, segmentId: segment.id, brandColor },
    });
  };

  const handleDeleteSegment = (segmentId: string) => {
    Alert.alert("ELIMINAR SEGMENTO", "¿DESEAS BORRAR ESTE SEGMENTO?", [
      { text: "CANCELAR", style: "cancel" },
      {
        text: "ELIMINAR",
        style: "destructive",
        onPress: async () => {
          try {
            console.log("🗑️ [show.tsx] Borrando segmento:", segmentId);
            await bookingService.deleteSegment(segmentId);
            loadShowData();
          } catch (err: any) {
            Alert.alert("Error", "No se pudo eliminar el segmento.");
          }
        },
      },
    ]);
  };

  const handleFinishShow = async (manualIncomes?: {
    bonus: number;
    sponsorship: number;
    merch: number;
    network: number;
    other: number;
  }) => {
    try {
      setLoading(true);
      console.log(
        "🏁 [show.tsx] Finalizando show para la semana:",
        currentWeek,
      );

      if (enableFinances && manualIncomes) {
        await bookingService.processShowFinances(
          saveId,
          currentWeek,
          manualIncomes,
        );
      }

      const nextWeek = currentWeek >= 50 ? 1 : currentWeek + 1;
      const nextSeason = currentWeek >= 50 ? season + 1 : season;

      await supabase
        .from("save_files")
        .update({ current_week: nextWeek, season: nextSeason })
        .eq("id", saveId);

      for (const item of roster) {
        const remaining = Math.max(0, item.contract_weeks_left - 1);
        await supabase
          .from("save_roster")
          .update({
            contract_weeks_left: remaining,
            status: remaining === 0 ? "released" : "active",
          })
          .eq("id", item.id);
      }

      Alert.alert(
        "¡SHOW FINALIZADO!",
        `HAS AVANZADO A LA TEMPORADA ${nextSeason} - SEMANA ${nextWeek}.`,
        [
          {
            text: "IR AL DASHBOARD",
            onPress: () => {
              setLoading(true);
              setTimeout(() => {
                router.replace({
                  pathname: "/(game)/dashboard" as any,
                  params: { saveId, brandColor },
                });
              }, 400);
            },
          },
        ],
        { cancelable: false },
      );
    } catch (error: any) {
      console.error("❌ [show.tsx] Error al finalizar show:", error.message);
      Alert.alert("Error", "No se pudo procesar el avance de la semana.");
      setLoading(false);
    }
  };

  const totalRatingSum = segments.reduce(
    (acc, curr) => acc + (curr.rating || 0),
    0,
  );
  const avgRating =
    segments.length > 0 ? (totalRatingSum / segments.length).toFixed(1) : "0.0";

  const handleMoveSegment = async (index: number, direction: "UP" | "DOWN") => {
    const targetIndex = direction === "UP" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= segments.length) return;

    const currentSegment = segments[index];
    const targetSegment = segments[targetIndex];

    try {
      await Promise.all([
        supabase
          .from("booking_segments")
          .update({ segment_order: targetSegment.segment_order })
          .eq("id", currentSegment.id),
        supabase
          .from("booking_segments")
          .update({ segment_order: currentSegment.segment_order })
          .eq("id", targetSegment.id),
      ]);

      loadShowData();
    } catch (error: any) {
      Alert.alert("Error", "No se pudo reordenar el segmento.");
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>PROCESANDO SHOW Y FINANZAS...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER SUPERIOR CON TOGGLES DE VISTA Y ACCIONES */}
      {phase === "BOOKING" && (
        <View style={styles.topBarWrapper}>
          {currentWeek > 1 && (
            <TouchableOpacity
              style={[
                styles.btnHistoryElite,
                {
                  borderColor: `${brandColor}80`,
                  backgroundColor: `${brandColor}15`,
                },
              ]}
              onPress={() => setShowHistoryModal(true)}
              activeOpacity={0.8}
            >
              <History size={14} color={brandColor} />
              <Text style={[styles.btnHistoryEliteText, { color: brandColor }]}>
                HISTORIAL
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.viewToggleBox}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === "LIST" && { backgroundColor: brandColor },
              ]}
              onPress={() => setViewMode("LIST")}
              activeOpacity={0.8}
            >
              <ListIcon
                size={14}
                color={viewMode === "LIST" ? "#FFF" : baseColors.textMuted}
              />
              <Text
                style={[
                  styles.toggleText,
                  viewMode === "LIST" && styles.toggleTextActive,
                ]}
              >
                LISTA
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleBtn,
                viewMode === "GRID" && { backgroundColor: brandColor },
              ]}
              onPress={() => setViewMode("GRID")}
              activeOpacity={0.8}
            >
              <GridIcon
                size={14}
                color={viewMode === "GRID" ? "#FFF" : baseColors.textMuted}
              />
              <Text
                style={[
                  styles.toggleText,
                  viewMode === "GRID" && styles.toggleTextActive,
                ]}
              >
                GRID
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {phase === "BOOKING" ? (
        <BookingCart
          segments={segments}
          season={season}
          currentWeek={currentWeek}
          avgRating={avgRating}
          enableFinances={enableFinances}
          currentBudget={currentBudget}
          rivalries={rivalries}
          viewMode={viewMode}
          brandColor={brandColor} // 👈 Se envía el brandColor obtenido dinámicamente de Supabase
          onOpenAddModal={handleOpenCreateSegment}
          onStartSimulation={() => setPhase("RESULTS")}
          onDeleteSegment={handleDeleteSegment}
          onEditSegment={handleEditSegment}
          onMoveSegment={handleMoveSegment}
        />
      ) : (
        <ShowResults
          segments={segments}
          currentWeek={currentWeek}
          rivalries={rivalries}
          saveId={saveId}
          enableFinances={enableFinances}
          onBackToBooking={() => setPhase("RESULTS")}
          onFinishShow={() => handleFinishShow()}
          onProcessFinancesWithIncomes={async (incomes) => {
            await handleFinishShow(incomes);
          }}
        />
      )}

      <MatchHistoryModal
        visible={showHistoryModal}
        saveId={saveId}
        currentWeek={currentWeek}
        enableFinances={enableFinances}
        onClose={() => setShowHistoryModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  topBarWrapper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  btnHistoryElite: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  btnHistoryEliteText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  viewToggleBox: {
    flexDirection: "row",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 10,
    padding: 3,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginLeft: "auto",
    gap: 4,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  toggleTextActive: {
    color: "#FFFFFF",
  },
});
