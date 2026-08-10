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
import { rivalryService } from "../../../services/rivalryService";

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
      "Finalizar Rivalidad 🏁",
      "¿Estás seguro de que deseas dar por concluida esta rivalidad?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, Finalizar",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await rivalryService.endRivalry(rivalryData.id);
              Alert.alert("Feudo Concluido", "La rivalidad se ha cerrado.");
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
        <Text style={styles.loadingText}>Cargando expediente del feudo...</Text>
      </View>
    );
  }

  if (!rivalryData) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF" }}>Rivalidad no encontrada.</Text>
      </View>
    );
  }

  const sideA =
    rivalryData.participants?.filter((p: any) => p.side === "A") || [];
  const sideB =
    rivalryData.participants?.filter((p: any) => p.side === "B") || [];
  const segments = rivalryData.segments || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Botón Volver */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>← Volver a Rivalidades</Text>
      </TouchableOpacity>

      {/* Tag de Estado, Tipo y Parte */}
      <View style={styles.headerBadgeRow}>
        <Text style={styles.typeBadge}>
          {rivalryData.type === "single"
            ? "FEUDO 1v1 SINGLE"
            : "FEUDO 2v2 TAG TEAM"}{" "}
          • Parte {rivalryData.rivalry_number || 1}
        </Text>
        <View
          style={[
            styles.statusBadge,
            rivalryData.is_active ? styles.statusActive : styles.statusEnded,
          ]}
        >
          <Text style={styles.statusText}>
            {rivalryData.is_active ? "🟢 EN CURSO" : "🏁 FINALIZADA"}
          </Text>
        </View>
      </View>

      {/* HERO CARD: FACE TO FACE (Con manejo seguro por si fueron liberados) */}
      <View style={styles.heroCard}>
        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO A</Text>
          {sideA.map((p: any) => {
            const rosterObj = Array.isArray(p.save_roster)
              ? p.save_roster[0]
              : p.save_roster;
            const w = rosterObj?.wrestlers;
            const wrestlerName = w?.name || rosterObj?.name || "Luchador";
            const ringLevel = rosterObj?.ring_level || 50;
            const micLevel = rosterObj?.mic || 3;

            return (
              <View key={p.id} style={styles.wrestlerBox}>
                {w?.image_url ? (
                  <Image source={{ uri: w.image_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                  </View>
                )}
                <Text style={styles.wrestlerName}>{wrestlerName}</Text>
                <Text style={styles.wrestlerStats}>
                  Ring {ringLevel} • Mic {micLevel}/5
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.vsBadge}>VS</Text>

        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO B</Text>
          {sideB.map((p: any) => {
            const rosterObj = Array.isArray(p.save_roster)
              ? p.save_roster[0]
              : p.save_roster;
            const w = rosterObj?.wrestlers;
            const wrestlerName = w?.name || rosterObj?.name || "Luchador";
            const ringLevel = rosterObj?.ring_level || 50;
            const micLevel = rosterObj?.mic || 3;

            return (
              <View key={p.id} style={styles.wrestlerBox}>
                {w?.image_url ? (
                  <Image source={{ uri: w.image_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                  </View>
                )}
                <Text style={styles.wrestlerName}>{wrestlerName}</Text>
                <Text style={styles.wrestlerStats}>
                  Ring {ringLevel} • Mic {micLevel}/5
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* SECCIÓN 1: INTENSIDAD DEL FEUDO */}
      <Text style={styles.sectionTitle}>Nivel de Intensidad</Text>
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
          >
            <Text style={styles.btnLevelText}>-</Text>
          </TouchableOpacity>

          <View style={styles.levelInfo}>
            <Text style={styles.levelNumber}>
              Nivel {rivalryData.level} / 4
            </Text>
            <Text style={styles.levelSub}>
              {rivalryData.level === 1 && "🔥 Tibio (Semanas iniciales)"}
              {rivalryData.level === 2 &&
                "🔥🔥 Caliente (Interacciones en shows)"}
              {rivalryData.level === 3 && "🔥🔥🔥 Intenso (Conflicto personal)"}
              {rivalryData.level === 4 && "💥 BLAZING / CLIMAX (Pico para PPV)"}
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
          >
            <Text style={styles.btnLevelText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECCIÓN 2: ESTADÍSTICAS Y TIEMPO */}
      <Text style={styles.sectionTitle}>Estadísticas del Feudo</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Inició en</Text>
          <Text style={styles.statValue}>
            Semana {rivalryData.created_at_week}
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Duración</Text>
          <Text style={styles.statValue}>
            {rivalryData.weeks_active} semanas
          </Text>
        </View>
      </View>

      {/* SECCIÓN 3: HISTORIAL DE COMBATES Y SEGMENTOS */}
      <Text style={styles.sectionTitle}>📜 Historial de Luchas en Shows</Text>
      {segments.length === 0 ? (
        <View style={styles.emptySegmentsCard}>
          <Text style={styles.emptyText}>
            Aún no se han bookeado luchas o promos asociadas directamente a este
            feudo.
          </Text>
        </View>
      ) : (
        segments.map((seg: any) => (
          <View key={seg.id} style={styles.segmentCard}>
            <View style={styles.segmentHeader}>
              <Text style={styles.segmentWeek}>Semana {seg.week_number}</Text>
              <Text style={styles.segmentRating}>
                ⭐ {seg.rating ? Number(seg.rating).toFixed(1) : "N/A"}
              </Text>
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
                  rosterObj?.wrestlers?.name || rosterObj?.name || "Luchador";
                return (
                  <Text
                    key={idx}
                    style={[
                      styles.participantText,
                      p.is_winner && styles.winnerParticipant,
                    ]}
                  >
                    {p.is_winner ? `🏆 ${wName}` : wName}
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
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnEndText}>🏁 Concluir Rivalidad</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  content: { padding: 16, paddingBottom: 40 },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#FFF", marginTop: 12 },
  backButton: { marginBottom: 16 },
  backButtonText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  headerBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  typeBadge: {
    color: "#AAA",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusActive: { backgroundColor: "#2E7D32" },
  statusEnded: { backgroundColor: "#444" },
  statusText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },

  /* HERO CARD */
  heroCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  heroSide: { flex: 1, alignItems: "center" },
  sideTitle: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 8,
  },
  wrestlerBox: { alignItems: "center", marginBottom: 8 },
  avatar: { width: 64, height: 60, borderRadius: 32, marginBottom: 6 },
  avatarPlaceholder: {
    width: 64,
    height: 60,
    borderRadius: 32,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  wrestlerName: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
  },
  wrestlerStats: { color: "#777", fontSize: 10, marginTop: 2 },
  vsBadge: {
    color: "#E50914",
    fontSize: 20,
    fontWeight: "900",
    marginHorizontal: 8,
  },

  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    marginTop: 10,
  },

  /* NIVEL */
  levelCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  levelControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnLevel: {
    backgroundColor: "#2A2A2A",
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnLevelDisabled: { opacity: 0.3 },
  btnLevelText: { color: "#FFF", fontSize: 22, fontWeight: "bold" },
  levelInfo: { flex: 1, alignItems: "center", paddingHorizontal: 10 },
  levelNumber: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  levelSub: {
    color: "#4CAF50",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    fontWeight: "600",
  },

  /* STATS GRID */
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statBox: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  statLabel: { color: "#888", fontSize: 11 },
  statValue: { color: "#FFF", fontSize: 15, fontWeight: "bold", marginTop: 4 },

  /* HISTORIAL DE COMBATES */
  segmentCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  segmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  segmentWeek: { color: "#888", fontSize: 11, fontWeight: "bold" },
  segmentRating: { color: "#FFD700", fontSize: 12, fontWeight: "bold" },
  segmentType: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 4,
  },
  segmentNotes: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 8,
    fontStyle: "italic",
  },
  participantsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#282828",
    paddingTop: 8,
  },
  participantText: { color: "#CCC", fontSize: 12 },
  winnerParticipant: { color: "#FFD700", fontWeight: "bold" },

  emptySegmentsCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginBottom: 10,
  },
  emptyText: { color: "#777", fontSize: 12, textAlign: "center" },

  /* ACCIONES */
  actionsBox: { marginTop: 10 },
  btnEnd: {
    backgroundColor: "#C62828",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnEndText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
});
