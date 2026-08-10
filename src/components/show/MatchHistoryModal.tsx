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
import {
  History,
  Star,
  Calendar,
  Trophy,
  DollarSign,
  Users,
  Mic,
} from "lucide-react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface MatchHistoryModalProps {
  visible: boolean;
  saveId: string;
  currentWeek: number;
  enableFinances: boolean;
  brandColor?: string;
  onClose: () => void;
}

export default function MatchHistoryModal({
  visible,
  saveId,
  currentWeek,
  enableFinances,
  brandColor = DEFAULT_BRAND_COLOR,
  onClose,
}: MatchHistoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [historySegments, setHistorySegments] = useState<BookingSegment[]>([]);

  // Generar lista de semanas pasadas disponibles (semana 1 hasta semana actual - 1)
  const availableWeeks = Array.from(
    { length: Math.max(0, currentWeek - 1) },
    (_, i) => i + 1,
  ).reverse();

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
      name: (wrestlerData?.name || "LUCHADOR").toUpperCase(),
      image: wrestlerData?.image_url,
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
        <View style={styles.headerRow}>
          <History size={18} color={brandColor} />
          <Text style={styles.modalTitle}>HISTORIAL DE CARTELERAS</Text>
        </View>
        <Text style={styles.modalSubtitle}>
          CONSULTA LOS RESULTADOS Y ESTADÍSTICAS DE SEMANAS ANTERIORES.
        </Text>

        {/* SELECTOR HORIZONTAL DE SEMANAS */}
        {availableWeeks.length === 0 ? (
          <View style={styles.emptyWeeksBox}>
            <Text style={styles.emptyText}>
              AÚN NO HAY SEMANAS PASADAS REGISTRADAS (ESTÁS EN LA SEMANA 1).
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.weeksScrollRow}
          >
            {availableWeeks.map((wk) => {
              const isSelected = selectedWeek === wk;
              return (
                <TouchableOpacity
                  key={`hist-week-${wk}`}
                  style={[
                    styles.weekChip,
                    isSelected && {
                      backgroundColor: brandColor,
                      borderColor: brandColor,
                    },
                  ]}
                  onPress={() => setSelectedWeek(wk)}
                  activeOpacity={0.8}
                >
                  <Calendar
                    size={12}
                    color={isSelected ? "#FFF" : baseColors.textMuted}
                  />
                  <Text
                    style={[
                      styles.weekChipText,
                      isSelected && styles.weekChipTextActive,
                    ]}
                  >
                    SEMANA {wk}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* CONTENIDO DEL HISTORIAL */}
        {loading ? (
          <ActivityIndicator
            color={brandColor}
            size="large"
            style={{ marginVertical: 40 }}
          />
        ) : historySegments.length === 0 ? (
          <View style={styles.emptyWeeksBox}>
            <Text style={styles.emptyText}>
              NO SE ENCONTRARON REGISTROS PARA LA SEMANA {selectedWeek}.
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
                <View style={styles.statLabelRow}>
                  <Star size={12} color="#FFD700" fill="#FFD700" />
                  <Text style={styles.summaryStatValue}>{avgRating}</Text>
                </View>
                <Text style={styles.summaryStatLabel}>RATING DEL SHOW</Text>
              </View>

              {enableFinances && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.summaryStatItem}>
                    <View style={styles.statLabelRow}>
                      <DollarSign size={14} color="#10B981" />
                      <Text style={styles.summaryStatCost}>
                        ${historicalShowCost.toLocaleString()}
                      </Text>
                    </View>
                    <Text style={styles.summaryStatLabel}>COSTO TOTAL</Text>
                  </View>
                </>
              )}
            </View>

            {/* LISTA DE SEGMENTOS DE ESA SEMANA */}
            {historySegments.map((seg, idx) => {
              const isMatch = seg.type === "MATCH";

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
                      {isMatch ? "MATCH" : "PROMO"}
                    </Text>

                    <View style={styles.ratingInline}>
                      <Star size={10} color="#FFD700" fill="#FFD700" />
                      <Text style={styles.segmentRatingText}>
                        {seg.rating || "N/A"}
                      </Text>
                    </View>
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
                        <View style={styles.teamHeaderLabelRow}>
                          {winningTeamNum === teamNums[0] && (
                            <Trophy size={10} color="#10B981" />
                          )}
                          <Text
                            style={[
                              styles.historyTeamLabel,
                              winningTeamNum === teamNums[0] &&
                                styles.winnerTextHighlight,
                            ]}
                          >
                            {winningTeamNum === teamNums[0]
                              ? "GANADOR"
                              : "BANDO 1"}
                          </Text>
                        </View>
                        <View style={styles.historyAvatarsRow}>
                          {teamsMap[teamNums[0]]?.map((p, i) => {
                            const info = getWrestlerInfo(p);
                            return (
                              <View
                                key={`h-t1-${i}`}
                                style={styles.avatarContainer}
                              >
                                <View style={styles.histAvatarFrame}>
                                  {info.image ? (
                                    <Image
                                      source={{ uri: info.image }}
                                      style={styles.histAvatar}
                                      resizeMode="cover"
                                    />
                                  ) : (
                                    <Users
                                      size={14}
                                      color={baseColors.textMuted}
                                    />
                                  )}
                                </View>
                                <Text style={styles.histName} numberOfLines={1}>
                                  {info.name}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>

                      <Text
                        style={[styles.historyVsText, { color: brandColor }]}
                      >
                        VS
                      </Text>

                      {/* Bando 2 */}
                      <View
                        style={[
                          styles.historyTeamBox,
                          winningTeamNum === teamNums[1] &&
                            styles.winnerTeamBoxHighlight,
                        ]}
                      >
                        <View style={styles.teamHeaderLabelRow}>
                          {winningTeamNum === teamNums[1] && (
                            <Trophy size={10} color="#10B981" />
                          )}
                          <Text
                            style={[
                              styles.historyTeamLabel,
                              winningTeamNum === teamNums[1] &&
                                styles.winnerTextHighlight,
                            ]}
                          >
                            {winningTeamNum === teamNums[1]
                              ? "GANADOR"
                              : "BANDO 2"}
                          </Text>
                        </View>
                        <View style={styles.historyAvatarsRow}>
                          {teamsMap[teamNums[1]]?.map((p, i) => {
                            const info = getWrestlerInfo(p);
                            return (
                              <View
                                key={`h-t2-${i}`}
                                style={styles.avatarContainer}
                              >
                                <View style={styles.histAvatarFrame}>
                                  {info.image ? (
                                    <Image
                                      source={{ uri: info.image }}
                                      style={styles.histAvatar}
                                      resizeMode="cover"
                                    />
                                  ) : (
                                    <Users
                                      size={14}
                                      color={baseColors.textMuted}
                                    />
                                  )}
                                </View>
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
                            <View style={styles.histAvatarFrame}>
                              {info.image ? (
                                <Image
                                  source={{ uri: info.image }}
                                  style={styles.histAvatar}
                                  resizeMode="cover"
                                />
                              ) : (
                                <Users size={14} color={baseColors.textMuted} />
                              )}
                            </View>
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
  container: {
    paddingHorizontal: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 2,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1.5,
  },
  modalSubtitle: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    marginTop: 2,
    marginBottom: spacing.md,
    letterSpacing: 0.8,
  },

  emptyWeeksBox: {
    padding: spacing.xl,
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1,
  },

  weeksScrollRow: {
    marginBottom: spacing.md,
    maxHeight: 44,
  },
  weekChip: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  weekChipText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  weekChipTextActive: {
    color: "#FFFFFF",
  },

  summaryHeaderCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  summaryStatItem: {
    alignItems: "center",
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  summaryStatValue: {
    color: "#FFD700",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  summaryStatCost: {
    color: "#10B981",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  summaryStatLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
    letterSpacing: 0.8,
  },
  divider: {
    width: 1,
    height: "80%",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },

  segmentHistoryCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  segmentIndex: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  matchBadge: {
    backgroundColor: "#E50914",
    color: "#FFFFFF",
  },
  promoBadge: {
    backgroundColor: "#007AFF",
    color: "#FFFFFF",
  },
  ratingInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
  },
  segmentRatingText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  segmentFormatText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs + 2,
    letterSpacing: 0.8,
  },

  historyMatchupRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  historyTeamBox: {
    flex: 1,
    alignItems: "center",
    padding: 6,
    borderRadius: 8,
  },
  winnerTeamBoxHighlight: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.4)",
  },
  teamHeaderLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 6,
  },
  historyTeamLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  winnerTextHighlight: {
    color: "#10B981",
  },
  historyAvatarsRow: {
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
  },
  historyMultiRow: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    flexWrap: "wrap",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  avatarContainer: {
    alignItems: "center",
    width: 56,
  },
  histAvatarFrame: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  histAvatar: {
    width: "100%",
    height: "100%",
  },
  histName: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  historyVsText: {
    fontWeight: typography.weights.heavy,
    fontSize: 12,
    marginHorizontal: 6,
    letterSpacing: 1.2,
  },
});
