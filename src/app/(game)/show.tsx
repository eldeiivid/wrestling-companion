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
import { supabase } from "../../lib/supabase";
import { bookingService, BookingSegment } from "../../services/bookingService";
import { gameService, SaveRosterItem } from "../../services/gameService";
import BookingCart from "../../components/show/BookingCart";
import ShowResults from "../../components/show/ShowResults";
import MatchHistoryModal from "../../components/show/MatchHistoryModal";

export default function ShowScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);

  // Fases del Show: 'BOOKING' (Cartelera) vs 'RESULTS' (Resultados/Estrellas)
  const [phase, setPhase] = useState<"BOOKING" | "RESULTS">("BOOKING");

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
    if (!saveId) return;
    try {
      setLoading(true);

      const { data: saveFile, error: saveError } = await supabase
        .from("save_files")
        .select("current_week, season, enable_finances, current_budget")
        .eq("id", saveId)
        .single();

      if (saveError) throw saveError;
      const week = saveFile.current_week || 1;
      setCurrentWeek(week);
      setSeason(saveFile.season || 1);
      setEnableFinances(!!saveFile.enable_finances);
      setCurrentBudget(Number(saveFile.current_budget || 0));

      // Cargar rivalidades activas
      const { data: rivalriesData } = await supabase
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

      // Cargar Roster y Segmentos
      const [rosterData, weekSegments] = await Promise.all([
        gameService.getSaveRoster(saveId),
        bookingService.getWeekSegments(saveId, week),
      ]);

      setRoster(rosterData.filter((r) => r.status === "active"));
      setSegments(weekSegments);
    } catch (error: any) {
      console.error("Error cargando show:", error.message);
      Alert.alert("Error", "No se pudo cargar la información del show.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  // Se ejecuta al tomar foco la pantalla
  useFocusEffect(
    useCallback(() => {
      loadShowData();
    }, [loadShowData]),
  );

  // Navegar a la pantalla de creación (Nuevo Segmento)
  const handleOpenCreateSegment = () => {
    router.push({
      pathname: "/(game)/create-segment" as any,
      params: { saveId, currentWeek },
    });
  };

  // Navegar a la pantalla de edición de un segmento existente
  const handleEditSegment = (segment: BookingSegment) => {
    router.push({
      pathname: "/(game)/create-segment" as any,
      params: { saveId, currentWeek, segmentId: segment.id },
    });
  };

  // Eliminar segmento
  const handleDeleteSegment = (segmentId: string) => {
    Alert.alert("Eliminar Segmento", "¿Deseas borrar este segmento?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await bookingService.deleteSegment(segmentId);
            loadShowData();
          } catch (err: any) {
            Alert.alert("Error", "No se pudo eliminar el segmento.");
          }
        },
      },
    ]);
  };

  // 🏁 Función central con retardo controlado para evitar bucles de navegación
  const handleFinishShow = async (manualIncomes?: {
    bonus: number;
    sponsorship: number;
    merch: number;
    network: number;
    other: number;
  }) => {
    try {
      setLoading(true);

      // 1. Procesar finanzas si están activas
      if (enableFinances && manualIncomes) {
        await bookingService.processShowFinances(
          saveId,
          currentWeek,
          manualIncomes,
        );
      }

      const nextWeek = currentWeek >= 50 ? 1 : currentWeek + 1;
      const nextSeason = currentWeek >= 50 ? season + 1 : season;

      // 2. Avanzar semana y temporada en la BD
      await supabase
        .from("save_files")
        .update({ current_week: nextWeek, season: nextSeason })
        .eq("id", saveId);

      // 3. Descontar semanas de contrato al roster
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

      // 🏆 Alerta de éxito con un leve respiro antes de redirigir al Dashboard
      Alert.alert(
        "¡Show Finalizado! 🏁",
        `Has avanzado a la Temporada ${nextSeason} - Semana ${nextWeek}.`,
        [
          {
            text: "Ir al Dashboard",
            onPress: () => {
              // Dejamos el indicador de carga activo un momento más
              setLoading(true);
              setTimeout(() => {
                router.replace({
                  pathname: "/(game)/dashboard" as any,
                  params: { saveId },
                });
              }, 400); // 400ms de respiro para asegurar sincronización con la BD
            },
          },
        ],
        { cancelable: false },
      );
    } catch (error: any) {
      console.error("Error al finalizar show:", error.message);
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

  // Reordenar segmentos (Subir / Bajar)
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
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 10 }}>
          Procesando Show y Finanzas...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {phase === "BOOKING" && currentWeek > 1 && (
        <TouchableOpacity
          style={styles.btnOpenHistory}
          onPress={() => setShowHistoryModal(true)}
        >
          <Text style={styles.btnOpenHistoryText}>
            📜 Ver Historial de Shows
          </Text>
        </TouchableOpacity>
      )}

      {phase === "BOOKING" ? (
        <BookingCart
          segments={segments}
          season={season}
          currentWeek={currentWeek}
          avgRating={avgRating}
          enableFinances={enableFinances}
          currentBudget={currentBudget}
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
          onBackToBooking={() => setPhase("BOOKING")}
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
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  btnOpenHistory: {
    backgroundColor: "#1E1E1E",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  btnOpenHistoryText: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
  },
});
