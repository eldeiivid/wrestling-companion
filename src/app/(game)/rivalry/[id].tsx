import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Flame,
  Swords,
  Star,
  User,
  Clock,
  Calendar,
  Trophy,
  Shield,
} from "lucide-react-native";
import { rivalryService } from "../../../services/rivalryService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function RivalryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loadingState, setLoadingState] = useState(true);
  const [rivalryData, setRivalryData] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Cargar Rivalidad y sus Segmentos por ID
  const fetchDetail = useCallback(async () => {
    if (!id) return;

    try {
      setLoadingState(true);
      const data = await rivalryService.getRivalryById(id);
      setRivalryData(data);
    } catch (error: any) {
      console.error("Error al cargar rivalidad:", error.message);
      Alert.alert("Error", error.message || "No se pudo cargar la rivalidad.");
    } finally {
      setLoadingState(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Cambiar Nivel de Intensidad
  const handleChangeLevel = async (delta: number) => {
    if (!rivalryData) return;
    const newLevel = rivalryData.level + delta;
    if (newLevel < 1 || newLevel > 4) return;

    try {
      setActionLoading(true);
      await rivalryService.updateLevel(rivalryData.id, newLevel);
      setRivalryData({ ...rivalryData, level: newLevel });
    } catch (error: any) {
      Alert.alert("Error", "No se pudo actualizar el nivel.");
    } finally {
      setActionLoading(false);
    }
  };

  // Finalizar Rivalidad
  const handleEndRivalry = () => {
    if (!rivalryData) return;

    Alert.alert(
      "FINALIZAR RIVALIDAD",
      "¿ESTÁS SEGURO DE QUE DESEAS DAR POR CONCLUIDA ESTA RIVALIDAD?",
      [
        { text: "CANCELAR", style: "cancel" },
        {
          text: "SÍ, FINALIZAR",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await rivalryService.endRivalry(rivalryData.id);
              Alert.alert("FEUDO CONCLUIDO", "La rivalidad se ha cerrado.");
              router.back();
            } catch (error: any) {
              Alert.alert("Error", "No se pudo finalizar la rivalidad.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  if (loadingState) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>CARGANDO EXPEDIENTE DEL FEUDO...</Text>
      </View>
    );
  }

  if (!rivalryData) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF", fontWeight: typography.weights.heavy }}>
          RIVALIDAD NO ENCONTRADA.
        </Text>
      </View>
    );
  }

  const sideA =
    rivalryData.participants?.filter((p: any) => p.side === "A") || [];
  const sideB =
    rivalryData.participants?.filter((p: any) => p.side === "B") || [];
  const segments = rivalryData.segments || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Botón Volver */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        activeOpacity={0.8}
      >
        <ArrowLeft size={16} color={DEFAULT_BRAND_COLOR} />
        <Text style={styles.backButtonText}>VOLVER A RIVALIDADES</Text>
      </TouchableOpacity>

      {/* Tag de Estado, Tipo y Parte */}
      <View style={styles.headerBadgeRow}>
        <Text style={styles.typeBadge}>
          {rivalryData.type === "single"
            ? "FEUDO 1V1 SINGLE"
            : "FEUDO 2V2 TAG TEAM"}{" "}
          • PARTE {rivalryData.rivalry_number || 1}
        </Text>
        <View
          style={[
            styles.statusBadge,
            rivalryData.is_active ? styles.statusActive : styles.statusEnded,
          ]}
        >
          <Text style={styles.statusText}>
            {rivalryData.is_active ? "EN CURSO" : "FINALIZADA"}
          </Text>
        </View>
      </View>

      {/* HERO CARD: FACE TO FACE */}
      <View style={styles.heroCard}>
        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO A</Text>
          {sideA.map((p: any) => {
            const rosterObj = Array.isArray(p.save_roster)
              ? p.save_roster[0]
              : p.save_roster;
            const w = rosterObj?.wrestlers;
            const wrestlerName = w?.name || rosterObj?.name || "LUCHADOR";
            const ringLevel = rosterObj?.ring_level || 50;
            const micLevel = rosterObj?.mic || 3;

            return (
              <View key={p.id} style={styles.wrestlerBox}>
                <View style={styles.avatarFrame}>
                  {w?.image_url ? (
                    <Image
                      source={{ uri: w.image_url }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <User size={24} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>
                <Text style={styles.wrestlerName} numberOfLines={1}>
                  {wrestlerName.toUpperCase()}
                </Text>
                <Text style={styles.wrestlerStats}>
                  RING {ringLevel} • MIC {micLevel}/5
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.vsBadgeBox}>
          <Text style={styles.vsBadge}>VS</Text>
        </View>

        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO B</Text>
          {sideB.map((p: any) => {
            const rosterObj = Array.isArray(p.save_roster)
              ? p.save_roster[0]
              : p.save_roster;
            const w = rosterObj?.wrestlers;
            const wrestlerName = w?.name || rosterObj?.name || "LUCHADOR";
            const ringLevel = rosterObj?.ring_level || 50;
            const micLevel = rosterObj?.mic || 3;

            return (
              <View key={p.id} style={styles.wrestlerBox}>
                <View style={styles.avatarFrame}>
                  {w?.image_url ? (
                    <Image
                      source={{ uri: w.image_url }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <User size={24} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>
                <Text style={styles.wrestlerName} numberOfLines={1}>
                  {wrestlerName.toUpperCase()}
                </Text>
                <Text style={styles.wrestlerStats}>
                  RING {ringLevel} • MIC {micLevel}/5
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* SECCIÓN 1: INTENSIDAD DEL FEUDO */}
      <Text style={styles.sectionTitle}>NIVEL DE INTENSIDAD</Text>
      <View style={styles.levelCard}>
        <View style={styles.levelControls}>
          <TouchableOpacity
            style={[
              styles.btnLevel,
              rivalryData.level <= 1 && styles.btnLevelDisabled,
            ]}
            onPress={() => handleChangeLevel(-1)}
            disabled={
              rivalryData.level <= 1 || actionLoading || !rivalryData.is_active
            }
            activeOpacity={0.8}
          >
            <Text style={styles.btnLevelText}>-</Text>
          </TouchableOpacity>

          <View style={styles.levelInfo}>
            <Text style={styles.levelNumber}>NV. {rivalryData.level} / 4</Text>
            <Text style={styles.levelSub}>
              {rivalryData.level === 1 && "TIBIO (SEMANAS INICIALES)"}
              {rivalryData.level === 2 && "CALIENTE (INTERACCIONES EN SHOWS)"}
              {rivalryData.level === 3 && "INTENSO (CONFLICTO PERSONAL)"}
              {rivalryData.level === 4 && "CLÍMAX / PPV (PICO DE RIVALIDAD)"}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.btnLevel,
              rivalryData.level >= 4 && styles.btnLevelDisabled,
            ]}
            onPress={() => handleChangeLevel(1)}
            disabled={
              rivalryData.level >= 4 || actionLoading || !rivalryData.is_active
            }
            activeOpacity={0.8}
          >
            <Text style={styles.btnLevelText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECCIÓN 2: ESTADÍSTICAS Y TIEMPO */}
      <Text style={styles.sectionTitle}>ESTADÍSTICAS DEL FEUDO</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>INICIÓ EN</Text>
          <Text style={styles.statValue}>
            SEMANA {rivalryData.created_at_week}
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>DURACIÓN</Text>
          <Text style={styles.statValue}>
            {rivalryData.weeks_active} SEMANAS
          </Text>
        </View>
      </View>

      {/* SECCIÓN 3: HISTORIAL DE COMBATES Y SEGMENTOS */}
      <Text style={styles.sectionTitle}>HISTORIAL DE LUCHAS EN SHOWS</Text>
      {segments.length === 0 ? (
        <View style={styles.emptySegmentsCard}>
          <Swords
            size={28}
            color={baseColors.textMuted}
            style={{ marginBottom: 6 }}
          />
          <Text style={styles.emptyText}>
            AÚN NO SE HAN BOOKEADO LUCHAS O PROMOS ASOCIADAS DIRECTAMENTE A ESTE
            FEUDO.
          </Text>
        </View>
      ) : (
        segments.map((seg: any) => (
          <View key={seg.id} style={styles.segmentCard}>
            <View style={styles.segmentHeader}>
              <View style={styles.weekTagRow}>
                <Clock size={12} color={baseColors.textMuted} />
                <Text style={styles.segmentWeek}>SEMANA {seg.week_number}</Text>
              </View>
              <View style={styles.ratingBox}>
                <Star size={11} color="#FFD700" fill="#FFD700" />
                <Text style={styles.segmentRating}>
                  {seg.rating ? Number(seg.rating).toFixed(1) : "N/A"}
                </Text>
              </View>
            </View>

            <Text style={styles.segmentType}>{seg.type.toUpperCase()}</Text>

            {seg.notes ? (
              <Text style={styles.segmentNotes}>{seg.notes}</Text>
            ) : null}

            <View style={styles.participantsRow}>
              {seg.segment_participants?.map((p: any, idx: number) => {
                const rosterObj = Array.isArray(p.save_roster)
                  ? p.save_roster[0]
                  : p.save_roster;
                const wName =
                  rosterObj?.wrestlers?.name || rosterObj?.name || "LUCHADOR";
                return (
                  <Text
                    key={idx}
                    style={[
                      styles.participantText,
                      p.is_winner && styles.winnerParticipant,
                    ]}
                  >
                    {p.is_winner
                      ? `🏆 ${wName.toUpperCase()}`
                      : wName.toUpperCase()}
                  </Text>
                );
              })}
            </View>
          </View>
        ))
      )}

      {/* SECCIÓN 4: ACCIONES */}
      {rivalryData.is_active && (
        <View style={styles.actionsBox}>
          <TouchableOpacity
            style={styles.btnEnd}
            onPress={handleEndRivalry}
            disabled={actionLoading}
            activeOpacity={0.82}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnEndText}>CONCLUIR RIVALIDAD</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 30,
  },
  center: {
    flex: 1,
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
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.md,
  },
  backButtonText: {
    color: DEFAULT_BRAND_COLOR,
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  headerBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  typeBadge: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderColor: "#10B981",
  },
  statusEnded: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* HERO CARD */
  heroCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(229, 9, 20, 0.35)",
    shadowColor: "#E50914",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  heroSide: {
    flex: 1,
    alignItems: "center",
  },
  sideTitle: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    letterSpacing: 1,
  },
  wrestlerBox: {
    alignItems: "center",
    marginBottom: 6,
    width: "100%",
  },
  avatarFrame: {
    width: 64,
    height: 76,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginBottom: 6,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 0.8,
  },
  wrestlerStats: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  vsBadgeBox: {
    paddingHorizontal: spacing.xs,
  },
  vsBadge: {
    color: "#E50914",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  /* NIVEL */
  levelCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  levelControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnLevel: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    width: 46,
    height: 46,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  btnLevelDisabled: {
    opacity: 0.3,
  },
  btnLevelText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: typography.weights.heavy,
  },
  levelInfo: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  levelNumber: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  levelSub: {
    color: "#10B981",
    fontSize: 9,
    textAlign: "center",
    marginTop: 3,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  /* STATS GRID */
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  statBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    width: "48%",
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginTop: 4,
  },

  /* HISTORIAL DE COMBATES */
  segmentCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  segmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  weekTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  segmentWeek: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  segmentRating: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },
  segmentType: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  segmentNotes: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.xs + 2,
    letterSpacing: 0.5,
  },
  participantsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    paddingTop: spacing.xs + 2,
  },
  participantText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  winnerParticipant: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
  },

  emptySegmentsCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    padding: spacing.lg,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    textAlign: "center",
  },

  /* ACCIONES */
  actionsBox: {
    marginTop: spacing.md,
  },
  btnEnd: {
    backgroundColor: "#E50914",
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnEndText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 2,
    letterSpacing: 1.5,
  },
});
