import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import {
  BookingSegment,
  SegmentParticipant,
} from "../../services/bookingService";
import { supabase } from "../../lib/supabase";
import { Trophy, Shield, BarChart3, X, Users, Mic } from "lucide-react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface SegmentPreviewModalProps {
  visible: boolean;
  segment: BookingSegment | null;
  brandColor?: string;
  onClose: () => void;
}

export default function SegmentPreviewModal({
  visible,
  segment,
  brandColor = DEFAULT_BRAND_COLOR,
  onClose,
}: SegmentPreviewModalProps) {
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [enableFinances, setEnableFinances] = useState(false);
  const [titleInfo, setTitleInfo] = useState<any>(null);
  const [headToHeadStats, setHeadToHeadStats] = useState<{
    totalMatches: number;
    team1Wins: number;
    team2Wins: number;
  }>({ totalMatches: 0, team1Wins: 0, team2Wins: 0 });

  const isMatch = segment?.type === "MATCH";

  const teamsMap: { [teamNum: number]: SegmentParticipant[] } = {};
  (segment?.participants || []).forEach((p) => {
    if (!teamsMap[p.team_number]) {
      teamsMap[p.team_number] = [];
    }
    teamsMap[p.team_number].push(p);
  });

  const sortedTeamNumbers = Object.keys(teamsMap)
    .map(Number)
    .sort((a, b) => a - b);

  const isTwoTeamsMatch = sortedTeamNumbers.length === 2;

  useEffect(() => {
    async function fetchData() {
      if (!segment) return;

      const segmentId = segment.id;
      const gameId = segment.game_id;

      try {
        setLoadingHistory(true);

        const [saveFileRes, matchDetailsRes] = await Promise.all([
          supabase
            .from("save_files")
            .select("enable_finances")
            .eq("id", gameId)
            .single(),
          isMatch
            ? supabase
                .from("match_details")
                .select("is_title_match, title_id")
                .eq("segment_id", segmentId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        ]);

        setEnableFinances(!!saveFileRes.data?.enable_finances);

        if (
          matchDetailsRes.data?.is_title_match &&
          matchDetailsRes.data?.title_id
        ) {
          const { data: titleData } = await supabase
            .from("save_titles")
            .select(
              `
              id,
              championships ( id, name, image_url, type, gender )
            `,
            )
            .eq("id", matchDetailsRes.data.title_id)
            .maybeSingle();

          setTitleInfo(titleData?.championships || null);
        } else {
          setTitleInfo(null);
        }

        if (!isMatch || !isTwoTeamsMatch) {
          setLoadingHistory(false);
          return;
        }

        const team1 = teamsMap[sortedTeamNumbers[0]] || [];
        const team2 = teamsMap[sortedTeamNumbers[1]] || [];

        if (team1.length === 0 || team2.length === 0) {
          setLoadingHistory(false);
          return;
        }

        const team1WrestlerIds = team1.map((p) => p.wrestler_id);
        const team2WrestlerIds = team2.map((p) => p.wrestler_id);

        const { data: pastParticipants } = await supabase
          .from("segment_participants")
          .select(
            `
            segment_id, wrestler_id, team_number, is_winner,
            segment:segment_id ( game_id, type )
          `,
          )
          .in("wrestler_id", [...team1WrestlerIds, ...team2WrestlerIds])
          .eq("segment.game_id", gameId)
          .eq("segment.type", "MATCH");

        if (!pastParticipants) {
          setHeadToHeadStats({ totalMatches: 0, team1Wins: 0, team2Wins: 0 });
          setLoadingHistory(false);
          return;
        }

        const segmentGroups: { [segId: string]: any[] } = {};
        pastParticipants.forEach((item) => {
          if (item.segment_id !== segmentId) {
            if (!segmentGroups[item.segment_id])
              segmentGroups[item.segment_id] = [];
            segmentGroups[item.segment_id].push(item);
          }
        });

        let total = 0;
        let t1Wins = 0;
        let t2Wins = 0;

        Object.values(segmentGroups).forEach((parts) => {
          const hasTeam1 = parts.some((p) =>
            team1WrestlerIds.includes(p.wrestler_id),
          );
          const hasTeam2 = parts.some((p) =>
            team2WrestlerIds.includes(p.wrestler_id),
          );

          if (hasTeam1 && hasTeam2) {
            total++;
            const t1Winner = parts.some(
              (p) => team1WrestlerIds.includes(p.wrestler_id) && p.is_winner,
            );
            const t2Winner = parts.some(
              (p) => team2WrestlerIds.includes(p.wrestler_id) && p.is_winner,
            );

            if (t1Winner) t1Wins++;
            if (t2Winner) t2Wins++;
          }
        });

        setHeadToHeadStats({
          totalMatches: total,
          team1Wins: t1Wins,
          team2Wins: t2Wins,
        });
      } catch (err) {
        console.error("Error al obtener datos del modal:", err);
      } finally {
        setLoadingHistory(false);
      }
    }

    if (visible) {
      fetchData();
    }
  }, [visible, segment]);

  if (!segment) return null;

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

  const stipulationObj: any = segment.match_details?.stipulations;
  const stipulationImage = stipulationObj?.image_url;

  const baseCost = isMatch
    ? Number(stipulationObj?.cost || 0)
    : Number(segment.promo_details?.promo_types?.cost || 0);

  const hasInterference = isMatch
    ? !!(segment.match_details as any)?.has_interference
    : false;

  const interferenceCost = hasInterference ? 2000 : 0;
  const segmentTotalCost = baseCost + interferenceCost;

  return (
    <CustomBottomSheet visible={visible} onClose={onClose}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.badgeRow}>
          <Text
            style={[
              styles.typeBadge,
              isMatch ? styles.matchBadge : styles.promoBadge,
            ]}
          >
            {isMatch ? "MATCH PREVIEW" : "PROMO PREVIEW"}
          </Text>
        </View>

        {/* TARJETA DE LUCHA TITULAR */}
        {segment.match_details?.is_title_match && (
          <View style={styles.titleMatchCard}>
            {titleInfo?.image_url ? (
              <Image
                source={{ uri: titleInfo.image_url }}
                style={styles.titleChampionshipImg}
                resizeMode="contain"
              />
            ) : (
              <Trophy size={24} color="#FFD700" />
            )}
            <View>
              <Text style={styles.titleMatchText}>LUCHA POR EL CAMPEONATO</Text>
              <Text style={styles.titleMatchName}>
                {(titleInfo?.name || "CAMPEONATO EN JUEGO").toUpperCase()}
              </Text>
            </View>
          </View>
        )}

        {/* RENDERING 2 BANDOS */}
        {isTwoTeamsMatch ? (
          <View style={styles.vsContainer}>
            <View style={styles.teamCol}>
              <Text style={[styles.teamColTitle, { color: brandColor }]}>
                BANDO 1 ({teamsMap[sortedTeamNumbers[0]]?.length || 0})
              </Text>
              {teamsMap[sortedTeamNumbers[0]]?.map((p, idx) => {
                const info = getWrestlerInfo(p);
                return (
                  <View
                    key={`preview-t1-${p.wrestler_id}-${idx}`}
                    style={styles.wrestlerBox}
                  >
                    <View style={styles.avatarFrame}>
                      {info.image ? (
                        <Image
                          source={{ uri: info.image }}
                          style={styles.avatar}
                          resizeMode="cover"
                        />
                      ) : (
                        <Users size={20} color={baseColors.textMuted} />
                      )}
                    </View>
                    <Text style={styles.wrestlerName}>{info.name}</Text>
                  </View>
                );
              })}
            </View>

            <View style={[styles.vsBadgeBox, { backgroundColor: brandColor }]}>
              <Text style={styles.vsBadgeText}>VS</Text>
            </View>

            <View style={styles.teamCol}>
              <Text style={[styles.teamColTitle, { color: brandColor }]}>
                BANDO 2 ({teamsMap[sortedTeamNumbers[1]]?.length || 0})
              </Text>
              {teamsMap[sortedTeamNumbers[1]]?.map((p, idx) => {
                const info = getWrestlerInfo(p);
                return (
                  <View
                    key={`preview-t2-${p.wrestler_id}-${idx}`}
                    style={styles.wrestlerBox}
                  >
                    <View style={styles.avatarFrame}>
                      {info.image ? (
                        <Image
                          source={{ uri: info.image }}
                          style={styles.avatar}
                          resizeMode="cover"
                        />
                      ) : (
                        <Users size={20} color={baseColors.textMuted} />
                      )}
                    </View>
                    <Text style={styles.wrestlerName}>{info.name}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.multiTeamGrid}>
            {sortedTeamNumbers.map((teamNum) => (
              <View
                key={`multi-team-card-${teamNum}`}
                style={styles.multiTeamGridCard}
              >
                <Text style={[styles.multiTeamTitle, { color: brandColor }]}>
                  BANDO {teamNum}
                </Text>
                <View style={styles.multiTeamWrestlersRow}>
                  {teamsMap[teamNum]?.map((p, pIdx) => {
                    const info = getWrestlerInfo(p);
                    return (
                      <View
                        key={`preview-multi-${p.wrestler_id}-${teamNum}-${pIdx}`}
                        style={styles.wrestlerBoxGrid}
                      >
                        <View style={styles.avatarFrameGrid}>
                          {info.image ? (
                            <Image
                              source={{ uri: info.image }}
                              style={styles.avatarGrid}
                              resizeMode="cover"
                            />
                          ) : (
                            <Users size={16} color={baseColors.textMuted} />
                          )}
                        </View>
                        <Text style={styles.wrestlerNameGrid} numberOfLines={2}>
                          {info.name}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* DETALLES DE LA LUCHA CON IMAGEN DE FONDO ABSOLUTA */}
        <View style={styles.detailsCardContainer}>
          {stipulationImage ? (
            <View style={styles.stipulationBgContainer}>
              <ImageBackground
                source={{ uri: stipulationImage }}
                style={StyleSheet.absoluteFillObject}
                imageStyle={{
                  borderRadius: 14,
                  opacity: 0.18,
                  width: "100%",
                  height: "100%",
                  resizeMode: "cover",
                }}
              />
              <View style={styles.detailsInnerContent}>
                <Text style={styles.detailsTitle}>DETALLES DEL SEGMENTO</Text>
                {isMatch ? (
                  <View style={styles.stipulationPreviewRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailItem}>
                        • FORMATO:{" "}
                        <Text style={styles.detailHighlight}>
                          {segment.match_details?.match_format_id?.toUpperCase()}
                        </Text>
                      </Text>
                      <Text style={styles.detailItem}>
                        • ESTIPULACIÓN:{" "}
                        <Text style={styles.detailHighlight}>
                          {segment.match_details?.stipulation_id?.toUpperCase()}
                        </Text>
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.detailItem}>
                    • PROMO:{" "}
                    <Text style={styles.detailHighlight}>
                      {segment.promo_details?.promo_types?.name?.toUpperCase() ||
                        segment.promo_details?.promo_type_id?.toUpperCase()}
                    </Text>
                  </Text>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.detailsCardPlain}>
              <Text style={styles.detailsTitle}>DETALLES DEL SEGMENTO</Text>
              {isMatch ? (
                <View style={styles.stipulationPreviewRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailItem}>
                      • FORMATO:{" "}
                      <Text style={styles.detailHighlight}>
                        {segment.match_details?.match_format_id?.toUpperCase()}
                      </Text>
                    </Text>
                    <Text style={styles.detailItem}>
                      • ESTIPULACIÓN:{" "}
                      <Text style={styles.detailHighlight}>
                        {segment.match_details?.stipulation_id?.toUpperCase()}
                      </Text>
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.detailItem}>
                  • PROMO:{" "}
                  <Text style={styles.detailHighlight}>
                    {segment.promo_details?.promo_types?.name?.toUpperCase() ||
                      segment.promo_details?.promo_type_id?.toUpperCase()}
                  </Text>
                </Text>
              )}
            </View>
          )}
        </View>

        {/* RESUMEN DE COSTOS */}
        {enableFinances && (
          <View style={styles.financeCard}>
            <Text style={styles.financeTitle}>COSTO DEL SEGMENTO</Text>
            <View style={styles.financeRow}>
              <Text style={styles.financeItemText}>
                {isMatch ? "• ESTIPULACIÓN" : "• TIPO DE PROMO"}:
              </Text>
              <Text style={styles.financeItemValue}>
                ${baseCost.toLocaleString()}
              </Text>
            </View>
            {hasInterference && (
              <View style={styles.financeRow}>
                <Text style={styles.financeItemText}>• INTERFERENCIA:</Text>
                <Text style={styles.financeItemValue}>+$2,000</Text>
              </View>
            )}
            <View style={styles.financeTotalRow}>
              <Text style={styles.financeTotalLabel}>TOTAL SEGMENTO:</Text>
              <Text style={styles.financeTotalValue}>
                ${segmentTotalCost.toLocaleString()}
              </Text>
            </View>
          </View>
        )}

        {/* ESTADÍSTICAS H2H */}
        {isMatch && isTwoTeamsMatch && (
          <View style={styles.h2hCard}>
            <Text style={styles.h2hTitle}>HISTORIAL CARA A CARA (H2H)</Text>

            {loadingHistory ? (
              <ActivityIndicator
                color="#FFD700"
                style={{ marginVertical: spacing.sm }}
              />
            ) : headToHeadStats.totalMatches === 0 ? (
              <Text style={styles.noH2hText}>
                ES LA PRIMERA VEZ QUE SE ENFRENTAN EN ESTA PARTIDA.
              </Text>
            ) : (
              <View style={styles.h2hStatsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.team1Wins}
                  </Text>
                  <Text style={styles.statLabel}>VICTORIAS BANDO 1</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.totalMatches}
                  </Text>
                  <Text style={styles.statLabel}>LUCHAS PREVIAS</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.team2Wins}
                  </Text>
                  <Text style={styles.statLabel}>VICTORIAS BANDO 2</Text>
                </View>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.btnClose}
          onPress={onClose}
          activeOpacity={0.82}
        >
          <Text style={styles.btnCloseText}>CERRAR PREVIEW</Text>
        </TouchableOpacity>
      </ScrollView>
    </CustomBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.lg,
  },
  badgeRow: {
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  matchBadge: {
    backgroundColor: "#E50914",
    color: "#FFFFFF",
  },
  promoBadge: {
    backgroundColor: "#007AFF",
    color: "#FFFFFF",
  },

  titleMatchCard: {
    backgroundColor: "rgba(26, 26, 26, 0.9)",
    borderWidth: 1.5,
    borderColor: "#FFD700",
    padding: spacing.md,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  titleChampionshipImg: {
    width: 46,
    height: 46,
    resizeMode: "contain",
  },
  titleMatchText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
  },
  titleMatchName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
    letterSpacing: 0.8,
  },

  /* 2 BANDOS */
  vsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  teamCol: {
    flex: 1,
    alignItems: "center",
  },
  teamColTitle: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs,
    letterSpacing: 1,
  },
  wrestlerBox: {
    alignItems: "center",
    marginVertical: 4,
  },
  avatarFrame: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
    textAlign: "center",
    letterSpacing: 0.6,
  },
  vsBadgeBox: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: spacing.xs,
  },
  vsBadgeText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 12,
    letterSpacing: 1.5,
  },

  /* MULTI-TEAM GRID */
  multiTeamGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
    marginBottom: spacing.md,
  },
  multiTeamGridCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.sm + 2,
    borderRadius: 14,
    width: "48%",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  multiTeamTitle: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs,
    textAlign: "center",
    letterSpacing: 1,
  },
  multiTeamWrestlersRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  wrestlerBoxGrid: {
    alignItems: "center",
    marginVertical: 2,
  },
  avatarFrameGrid: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarGrid: {
    width: "100%",
    height: "100%",
  },
  wrestlerNameGrid: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
    textAlign: "center",
    letterSpacing: 0.5,
  },

  /* DETALLES DE LA LUCHA CON IMAGEN ABSOLUTA DE FONDO */
  detailsCardContainer: {
    marginBottom: spacing.md,
  },
  stipulationBgContainer: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
  },
  detailsInnerContent: {
    padding: spacing.md,
    zIndex: 1,
  },
  detailsCardPlain: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  detailsTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    letterSpacing: 1.2,
  },
  stipulationPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailItem: {
    color: baseColors.textMuted,
    fontSize: typography.sizes.xs,
    marginBottom: 4,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  detailHighlight: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
  },

  /* COSTO EN PREVIEW */
  financeCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  financeTitle: {
    color: "#10B981",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    letterSpacing: 1.2,
  },
  financeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  financeItemText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
  },
  financeItemValue: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  financeTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  financeTotalLabel: {
    color: "#FFD700",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  financeTotalValue: {
    color: "#FFD700",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* H2H */
  h2hCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  h2hTitle: {
    color: "#FFD700",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    textAlign: "center",
    letterSpacing: 1.2,
  },
  noH2hText: {
    color: baseColors.textMuted,
    fontStyle: "italic",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    paddingVertical: spacing.xs,
    letterSpacing: 0.8,
  },
  h2hStatsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: spacing.xs,
  },
  statBox: {
    alignItems: "center",
  },
  statNum: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
    letterSpacing: 0.8,
  },

  btnClose: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnCloseText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.5,
  },
});
