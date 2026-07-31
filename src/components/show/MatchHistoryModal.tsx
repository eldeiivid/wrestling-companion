import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from "react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import { supabase } from "../../lib/supabase";
import {
  BookingSegment,
  SegmentParticipant,
} from "../../services/bookingService";

interface MatchHistoryModalProps {
  visible: boolean;
  saveId: string;
  currentWeek: number;
  enableFinances: boolean;
  onClose: () => void;
}

export default function MatchHistoryModal({
  visible,
  saveId,
  currentWeek,
  enableFinances,
  onClose,
}: MatchHistoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [historySegments, setHistorySegments] = useState<BookingSegment[]>([]);

  // Generar lista de semanas pasadas disponibles (desde la semana 1 hasta la semana actual - 1)
  const availableWeeks = Array.from(
    { length: Math.max(0, currentWeek - 1) },
    (_, i) => i + 1,
  ).reverse(); // Para ver primero las más recientes (ej. semana 3, 2, 1)

  // Seleccionar por defecto la semana inmediatamente anterior al abrir
  useEffect(() => {
    if (visible && availableWeeks.length > 0) {
      setSelectedWeek(availableWeeks[0]);
    }
  }, [visible, currentWeek]);

  // Cargar los segmentos y resultados de la semana elegida
  useEffect(() => {
    async function fetchWeekHistory() {
      if (!visible || !saveId || !selectedWeek) return;

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("booking_segments")
          .select(
            `
            *,
            match_details (
              *,
              stipulations (name, cost)
            ),
            promo_details (
              *,
              promo_types (name, cost)
            ),
            participants:segment_participants (
              id,
              wrestler_id,
              team_number,
              is_winner,
              roster:wrestler_id (
                id,
                wrestlers (id, name, image_url)
              )
            )
          `,
          )
          .eq("game_id", saveId)
          .eq("week_number", selectedWeek)
          .order("segment_order", { ascending: true });

        if (error) throw error;
        setHistorySegments(data || []);
      } catch (err) {
        console.error("Error al cargar historial de la semana:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchWeekHistory();
  }, [visible, selectedWeek, saveId]);

  // Helper para extraer nombre e imagen del luchador
  const getWrestlerInfo = (p: SegmentParticipant) => {
    const rawRoster: any = p.roster;
    const rosterItem = Array.isArray(rawRoster) ? rawRoster[0] : rawRoster;
    const rawWrestler =
      rosterItem?.wrestlers || (p as any).wrestlers || rosterItem;
    const wrestlerData = Array.isArray(rawWrestler)
      ? rawWrestler[0]
      : rawWrestler;

    return {
      name: wrestlerData?.name || "Luchador",
      image: wrestlerData?.image_url || "https://via.placeholder.com/100",
    };
  };

  // Calcular costo total del show histórico si las finanzas están activas
  const historicalShowCost = historySegments.reduce((acc, seg) => {
    let cost = 0;
    if (seg.type === "MATCH") {
      cost += Number(seg.match_details?.stipulations?.cost || 0);
      if (seg.match_details?.has_interference) cost += 2000;
    } else {
      cost += Number(seg.promo_details?.promo_types?.cost || 0);
    }
    return acc + cost;
  }, 0);

  const totalRatingSum = historySegments.reduce(
    (acc, curr) => acc + (curr.rating || 0),
    0,
  );
  const avgRating =
    historySegments.length > 0
      ? (totalRatingSum / historySegments.length).toFixed(1)
      : "0.0";

  return (
    <CustomBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.modalTitle}>📜 Historial de Carteleras</Text>
        <Text style={styles.modalSubtitle}>
          Consulta los resultados y estadísticas de semanas anteriores.
        </Text>

        {/* SELECTOR HORIZONTAL DE SEMANAS */}
        {availableWeeks.length === 0 ? (
          <View style={styles.emptyWeeksBox}>
            <Text style={styles.emptyText}>
              ⚡ Aún no hay semanas pasadas registradas (estás en la semana 1).
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.weeksScrollRow}
          >
            {availableWeeks.map((wk) => (
              <TouchableOpacity
                key={`hist-week-${wk}`}
                style={[
                  styles.weekChip,
                  selectedWeek === wk && styles.weekChipActive,
                ]}
                onPress={() => setSelectedWeek(wk)}
              >
                <Text
                  style={[
                    styles.weekChipText,
                    selectedWeek === wk && styles.weekChipTextActive,
                  ]}
                >
                  Semana {wk}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* CONTENIDO DEL HISTORIAL */}
        {loading ? (
          <ActivityIndicator
            color="#FFD700"
            size="large"
            style={{ marginVertical: 40 }}
          />
        ) : historySegments.length === 0 ? (
          <View style={styles.emptyWeeksBox}>
            <Text style={styles.emptyText}>
              No se encontraron registros para la Semana {selectedWeek}.
            </Text>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
          >
            {/* RESUMEN DEL SHOW PASADO */}
            <View style={styles.summaryHeaderCard}>
              <View style={styles.summaryStatItem}>
                <Text style={styles.summaryStatValue}>⭐ {avgRating}</Text>
                <Text style={styles.summaryStatLabel}>Rating del Show</Text>
              </View>

              {enableFinances && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.summaryStatItem}>
                    <Text style={styles.summaryStatCost}>
                      ${historicalShowCost.toLocaleString()}
                    </Text>
                    <Text style={styles.summaryStatLabel}>Costo Total</Text>
                  </View>
                </>
              )}
            </View>

            {/* LISTA DE SEGMENTOS DE ESA SEMANA */}
            {historySegments.map((seg, idx) => {
              const isMatch = seg.type === "MATCH";

              // Agrupar por bando
              const teamsMap: { [teamNum: number]: SegmentParticipant[] } = {};
              (seg.participants || []).forEach((p) => {
                if (!teamsMap[p.team_number]) teamsMap[p.team_number] = [];
                teamsMap[p.team_number].push(p);
              });
              const teamNums = Object.keys(teamsMap)
                .map(Number)
                .sort((a, b) => a - b);

              const winningTeamNum = seg.match_details?.winner_team_number;

              return (
                <View
                  key={`history-seg-${seg.id}`}
                  style={styles.segmentHistoryCard}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.segmentIndex}>#{idx + 1}</Text>
                    <Text
                      style={[
                        styles.typeBadge,
                        isMatch ? styles.matchBadge : styles.promoBadge,
                      ]}
                    >
                      {isMatch ? "🤼 MATCH" : "🎤 PROMO"}
                    </Text>
                    <Text style={styles.segmentRatingText}>
                      ⭐ {seg.rating || "N/A"}
                    </Text>
                  </View>

                  <Text style={styles.segmentFormatText}>
                    {isMatch
                      ? `${seg.match_details?.match_format_id?.toUpperCase()} • ${seg.match_details?.stipulation_id?.toUpperCase()}`
                      : `${seg.promo_details?.promo_types?.name?.toUpperCase() || "PROMO"}`}
                  </Text>

                  {/* VISUALIZACIÓN DE PARTICIPANTES Y GANADOR */}
                  {isMatch && teamNums.length === 2 ? (
                    <View style={styles.historyMatchupRow}>
                      {/* Bando 1 */}
                      <View
                        style={[
                          styles.historyTeamBox,
                          winningTeamNum === teamNums[0] &&
                            styles.winnerTeamBoxHighlight,
                        ]}
                      >
                        <Text style={styles.historyTeamLabel}>
                          {winningTeamNum === teamNums[0]
                            ? "🏆 GANADOR"
                            : "BANDO 1"}
                        </Text>
                        <View style={styles.historyAvatarsRow}>
                          {teamsMap[teamNums[0]]?.map((p, i) => {
                            const info = getWrestlerInfo(p);
                            return (
                              <View
                                key={`h-t1-${i}`}
                                style={styles.avatarContainer}
                              >
                                <Image
                                  source={{ uri: info.image }}
                                  style={styles.histAvatar}
                                />
                                <Text style={styles.histName} numberOfLines={1}>
                                  {info.name}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>

                      <Text style={styles.historyVsText}>VS</Text>

                      {/* Bando 2 */}
                      <View
                        style={[
                          styles.historyTeamBox,
                          winningTeamNum === teamNums[1] &&
                            styles.winnerTeamBoxHighlight,
                        ]}
                      >
                        <Text style={styles.historyTeamLabel}>
                          {winningTeamNum === teamNums[1]
                            ? "🏆 GANADOR"
                            : "BANDO 2"}
                        </Text>
                        <View style={styles.historyAvatarsRow}>
                          {teamsMap[teamNums[1]]?.map((p, i) => {
                            const info = getWrestlerInfo(p);
                            return (
                              <View
                                key={`h-t2-${i}`}
                                style={styles.avatarContainer}
                              >
                                <Image
                                  source={{ uri: info.image }}
                                  style={styles.histAvatar}
                                />
                                <Text style={styles.histName} numberOfLines={1}>
                                  {info.name}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.historyMultiRow}>
                      {(seg.participants || []).map((p, i) => {
                        const info = getWrestlerInfo(p);
                        return (
                          <View
                            key={`h-multi-${i}`}
                            style={styles.avatarContainer}
                          >
                            <Image
                              source={{ uri: info.image }}
                              style={styles.histAvatar}
                            />
                            <Text style={styles.histName} numberOfLines={1}>
                              {info.name}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </CustomBottomSheet>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 4 },
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  modalSubtitle: {
    color: "#888",
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 14,
  },

  emptyWeeksBox: { padding: 30, alignItems: "center" },
  emptyText: {
    color: "#777",
    fontSize: 13,
    textAlign: "center",
    fontStyle: "italic",
  },

  weeksScrollRow: { marginBottom: 16, maxHeight: 40 },
  weekChip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#333",
  },
  weekChipActive: { backgroundColor: "#E50914", borderColor: "#E50914" },
  weekChipText: { color: "#AAA", fontSize: 12, fontWeight: "bold" },
  weekChipTextActive: { color: "#FFF" },

  summaryHeaderCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#333",
  },
  summaryStatItem: { alignItems: "center" },
  summaryStatValue: { color: "#FFD700", fontSize: 16, fontWeight: "bold" },
  summaryStatCost: { color: "#28A745", fontSize: 16, fontWeight: "bold" },
  summaryStatLabel: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginTop: 2,
  },
  divider: { width: 1, height: "70%", backgroundColor: "#333" },

  segmentHistoryCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  segmentIndex: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    fontWeight: "bold",
  },
  matchBadge: { backgroundColor: "#E50914", color: "#FFF" },
  promoBadge: { backgroundColor: "#2196F3", color: "#FFF" },
  segmentRatingText: {
    color: "#FFD700",
    fontWeight: "bold",
    fontSize: 12,
    marginLeft: "auto",
  },
  segmentFormatText: {
    color: "#AAA",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
  },

  historyMatchupRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#151515",
    padding: 8,
    borderRadius: 8,
  },
  historyTeamBox: {
    flex: 1,
    alignItems: "center",
    padding: 6,
    borderRadius: 6,
  },
  winnerTeamBoxHighlight: {
    backgroundColor: "rgba(40, 167, 69, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(40, 167, 69, 0.4)",
  },
  historyTeamLabel: {
    color: "#888",
    fontSize: 9,
    fontWeight: "bold",
    marginBottom: 6,
  },
  historyAvatarsRow: { flexDirection: "row", gap: 6, justifyContent: "center" },
  historyMultiRow: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    flexWrap: "wrap",
    backgroundColor: "#151515",
    padding: 8,
    borderRadius: 8,
  },
  avatarContainer: { alignItems: "center", width: 56 },
  histAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#444",
    backgroundColor: "#2A2A2A",
  },
  histName: {
    color: "#FFF",
    fontSize: 9,
    fontWeight: "bold",
    marginTop: 3,
    textAlign: "center",
  },
  historyVsText: {
    color: "#E50914",
    fontWeight: "bold",
    fontSize: 12,
    marginHorizontal: 6,
  },
});
