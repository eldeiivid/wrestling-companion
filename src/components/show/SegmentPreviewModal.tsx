import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import {
  BookingSegment,
  SegmentParticipant,
} from "../../services/bookingService";
import { supabase } from "../../lib/supabase";

interface SegmentPreviewModalProps {
  visible: boolean;
  segment: BookingSegment | null;
  onClose: () => void;
}

export default function SegmentPreviewModal({
  visible,
  segment,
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

        // 1. Consultar Finanzas y Título en juego si aplica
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

  // 📸 Helper seguro para extraer nombre e imagen del luchador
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

  // 🖼️ Obtener la imagen de la estipulación de Supabase si existe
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
            {isMatch ? "🤼 MATCH PREVIEW" : "🎤 PROMO PREVIEW"}
          </Text>
        </View>

        {/* 🏆 TARJETA DE LUCHA TITULAR CON IMAGEN */}
        {segment.match_details?.is_title_match && (
          <View style={styles.titleMatchCard}>
            {titleInfo?.image_url ? (
              <Image
                source={{ uri: titleInfo.image_url }}
                style={styles.titleChampionshipImg}
              />
            ) : null}
            <View>
              <Text style={styles.titleMatchText}>LUCHA POR EL CAMPEONATO</Text>
              <Text style={styles.titleMatchName}>
                {titleInfo?.name || "Campeonato en Juego"}
              </Text>
            </View>
          </View>
        )}

        {/* RENDERING SEGÚN CANTIDAD DE BANDOS */}
        {isTwoTeamsMatch ? (
          <View style={styles.vsContainer}>
            <View style={styles.teamCol}>
              <Text style={styles.teamColTitle}>
                BANDO 1 ({teamsMap[sortedTeamNumbers[0]]?.length || 0})
              </Text>
              {teamsMap[sortedTeamNumbers[0]]?.map((p, idx) => {
                const info = getWrestlerInfo(p);
                return (
                  <View
                    key={`preview-t1-${p.wrestler_id}-${idx}`}
                    style={styles.wrestlerBox}
                  >
                    <Image source={{ uri: info.image }} style={styles.avatar} />
                    <Text style={styles.wrestlerName}>{info.name}</Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.vsBadgeBox}>
              <Text style={styles.vsBadgeText}>VS</Text>
            </View>

            <View style={styles.teamCol}>
              <Text style={styles.teamColTitle}>
                BANDO 2 ({teamsMap[sortedTeamNumbers[1]]?.length || 0})
              </Text>
              {teamsMap[sortedTeamNumbers[1]]?.map((p, idx) => {
                const info = getWrestlerInfo(p);
                return (
                  <View
                    key={`preview-t2-${p.wrestler_id}-${idx}`}
                    style={styles.wrestlerBox}
                  >
                    <Image source={{ uri: info.image }} style={styles.avatar} />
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
                <Text style={styles.multiTeamTitle}>BANDO {teamNum}</Text>
                <View style={styles.multiTeamWrestlersRow}>
                  {teamsMap[teamNum]?.map((p, pIdx) => {
                    const info = getWrestlerInfo(p);
                    return (
                      <View
                        key={`preview-multi-${p.wrestler_id}-${teamNum}-${pIdx}`}
                        style={styles.wrestlerBoxGrid}
                      >
                        <Image
                          source={{ uri: info.image }}
                          style={styles.avatarGrid}
                        />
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

        {/* 🎨 DETALLES DE LA LUCHA CON IMAGEN DE ESTIPULACIÓN */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Detalles del Segmento</Text>
          {isMatch ? (
            <View style={styles.stipulationPreviewRow}>
              {stipulationImage ? (
                <Image
                  source={{ uri: stipulationImage }}
                  style={styles.stipulationThumbLarge}
                />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.detailItem}>
                  • Formato:{" "}
                  <Text style={styles.detailHighlight}>
                    {segment.match_details?.match_format_id?.toUpperCase()}
                  </Text>
                </Text>
                <Text style={styles.detailItem}>
                  • Estipulación:{" "}
                  <Text style={styles.detailHighlight}>
                    {segment.match_details?.stipulation_id?.toUpperCase()}
                  </Text>
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.detailItem}>
              • Promo:{" "}
              <Text style={styles.detailHighlight}>
                {segment.promo_details?.promo_types?.name?.toUpperCase() ||
                  segment.promo_details?.promo_type_id?.toUpperCase()}
              </Text>
            </Text>
          )}
        </View>

        {/* 💰 RESUMEN DE COSTOS */}
        {enableFinances && (
          <View style={styles.financeCard}>
            <Text style={styles.financeTitle}>💸 Costo del Segmento</Text>
            <View style={styles.financeRow}>
              <Text style={styles.financeItemText}>
                {isMatch ? "• Estipulación" : "• Tipo de Promo"}:
              </Text>
              <Text style={styles.financeItemValue}>
                ${baseCost.toLocaleString()}
              </Text>
            </View>
            {hasInterference && (
              <View style={styles.financeRow}>
                <Text style={styles.financeItemText}>• Interferencia:</Text>
                <Text style={styles.financeItemValue}>+$2,000</Text>
              </View>
            )}
            <View style={styles.financeTotalRow}>
              <Text style={styles.financeTotalLabel}>Total Segmento:</Text>
              <Text style={styles.financeTotalValue}>
                ${segmentTotalCost.toLocaleString()}
              </Text>
            </View>
          </View>
        )}

        {/* ESTADÍSTICAS H2H */}
        {isMatch && isTwoTeamsMatch && (
          <View style={styles.h2hCard}>
            <Text style={styles.h2hTitle}>📊 Historial Cara a Cara (H2H)</Text>

            {loadingHistory ? (
              <ActivityIndicator
                color="#FFD700"
                style={{ marginVertical: 10 }}
              />
            ) : headToHeadStats.totalMatches === 0 ? (
              <Text style={styles.noH2hText}>
                ⚡ Es la primera vez que se enfrentan en esta partida.
              </Text>
            ) : (
              <View style={styles.h2hStatsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.team1Wins}
                  </Text>
                  <Text style={styles.statLabel}>Victorias Bando 1</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.totalMatches}
                  </Text>
                  <Text style={styles.statLabel}>Luchas Previas</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statNum}>
                    {headToHeadStats.team2Wins}
                  </Text>
                  <Text style={styles.statLabel}>Victorias Bando 2</Text>
                </View>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity onPress={onClose} style={styles.btnClose}>
          <Text style={styles.btnCloseText}>CERRAR PREVIEW</Text>
        </TouchableOpacity>
      </ScrollView>
    </CustomBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 20 },
  badgeRow: { alignItems: "center", marginBottom: 10 },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: "bold",
  },
  matchBadge: { backgroundColor: "#E50914", color: "#FFF" },
  promoBadge: { backgroundColor: "#2196F3", color: "#FFF" },

  titleMatchCard: {
    backgroundColor: "#1A1A1A",
    borderWidth: 1,
    borderColor: "#FFD700",
    padding: 10,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  titleChampionshipImg: {
    width: 42,
    height: 42,
    resizeMode: "contain",
  },
  titleMatchText: { color: "#FFD700", fontWeight: "bold", fontSize: 11 },
  titleMatchName: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },

  /* ESTILOS PARA 2 BANDOS */
  vsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
  },
  teamCol: { flex: 1, alignItems: "center" },
  teamColTitle: {
    color: "#E50914",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
  },
  wrestlerBox: { alignItems: "center", marginVertical: 4 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: "#333",
    backgroundColor: "#2A2A2A",
  },
  wrestlerName: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 4,
    textAlign: "center",
  },
  vsBadgeBox: {
    backgroundColor: "#E50914",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  vsBadgeText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },

  /* ESTILOS EN CUADRÍCULA PARALELA (MOSAICO 2x2) */
  multiTeamGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    marginBottom: 14,
  },
  multiTeamGridCard: {
    backgroundColor: "#1E1E1E",
    padding: 10,
    borderRadius: 10,
    width: "48%",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  multiTeamTitle: {
    color: "#E50914",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
    textAlign: "center",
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
  avatarGrid: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#333",
    backgroundColor: "#2A2A2A",
  },
  wrestlerNameGrid: {
    color: "#FFF",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
    textAlign: "center",
  },

  detailsCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  detailsTitle: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
  },
  stipulationPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stipulationThumbLarge: {
    width: 56,
    height: 40,
    borderRadius: 6,
    backgroundColor: "#111",
  },
  detailItem: { color: "#AAA", fontSize: 12, marginBottom: 4 },
  detailHighlight: { color: "#FFF", fontWeight: "bold" },

  /* 💰 Estilos Tarjeta de Costo en Preview */
  financeCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#28A745",
  },
  financeTitle: {
    color: "#28A745",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
  },
  financeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  financeItemText: {
    color: "#AAA",
    fontSize: 12,
  },
  financeItemValue: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  financeTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
  },
  financeTotalLabel: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
  },
  financeTotalValue: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
  },

  h2hCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#333",
  },
  h2hTitle: {
    color: "#FFD700",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
    textAlign: "center",
  },
  noH2hText: {
    color: "#888",
    fontStyle: "italic",
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 6,
  },
  h2hStatsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 6,
  },
  statBox: { alignItems: "center" },
  statNum: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  statLabel: { color: "#777", fontSize: 10, marginTop: 2 },

  btnClose: {
    backgroundColor: "#2A2A2A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 6,
  },
  btnCloseText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
});
