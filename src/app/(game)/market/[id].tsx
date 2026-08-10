import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  User,
  Shield,
  Mic,
  Trophy,
  Flame,
  Award,
  Calendar,
  Clock,
  Check,
} from "lucide-react-native";
import { supabase } from "../../../lib/supabase";
import { marketService } from "../../../services/marketService";
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function WrestlerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const wrestlerId = params.id as string;
  const saveId = params.saveId as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

  const [loading, setLoading] = useState(true);
  const [wrestler, setWrestler] = useState<any>(null);
  const [saveRosterInfo, setSaveRosterInfo] = useState<any>(null);
  const [careerHistory, setCareerHistory] = useState<any[]>([]);
  const [titleHistory, setTitleHistory] = useState<any[]>([]);
  const [rivalryHistory, setRivalryHistory] = useState<any[]>([]);
  const [saveInfo, setSaveInfo] = useState<any>(null);

  // 📝 Estados para el Modal de Contratación desde el Perfil
  const [showSignModal, setShowSignModal] = useState(false);
  const [contractWeeks, setContractWeeks] = useState("50");
  const [signingCost, setSigningCost] = useState("0");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    async function fetchWrestlerDetails() {
      if (!wrestlerId) return;
      try {
        setLoading(true);

        // 1. Obtener la información base del luchador y de la partida
        const [wrestlerRes, saveInfoRes] = await Promise.all([
          supabase.from("wrestlers").select("*").eq("id", wrestlerId).single(),
          saveId ? marketService.getSaveInfo(saveId) : Promise.resolve(null),
        ]);

        if (wrestlerRes.error) throw wrestlerRes.error;
        setWrestler(wrestlerRes.data);
        setSaveInfo(saveInfoRes);

        if (saveId) {
          // 2. Verificar si está en save_roster en esta partida
          const { data: rosterData } = await supabase
            .from("save_roster")
            .select("*")
            .eq("save_file_id", saveId)
            .eq("wrestler_id", wrestlerId)
            .maybeSingle();

          setSaveRosterInfo(rosterData || null);
          const rosterItemId = rosterData?.id;

          if (rosterItemId) {
            // 3. 📜 Obtener historial de combates
            const { data: historyData, error: historyErr } = await supabase
              .from("segment_participants")
              .select(
                `
                id,
                team_number,
                is_winner,
                segment:segment_id (
                  id,
                  game_id,
                  week_number,
                  type,
                  rating,
                  match_details ( match_format_id, stipulation_id, is_title_match ),
                  promo_details ( promo_type_id )
                )
              `,
              )
              .eq("wrestler_id", rosterItemId);

            if (!historyErr && historyData) {
              const formattedHistory = historyData
                .filter(
                  (item: any) =>
                    item.segment && item.segment.game_id === saveId,
                )
                .sort(
                  (a: any, b: any) =>
                    b.segment.week_number - a.segment.week_number,
                );

              setCareerHistory(formattedHistory);
            }

            // 4. 🏆 Obtener Historial de Títulos Ganados
            const { data: reignsData, error: reignsErr } = await supabase
              .from("title_reigns")
              .select(
                `
                id,
                reign_number,
                won_week,
                lost_week,
                successful_defenses,
                save_title:save_title_id (
                  id,
                  name,
                  championships ( id, name, image_url )
                )
              `,
              )
              .or(
                `champion_id.eq.${rosterItemId},champion_2_id.eq.${rosterItemId}`,
              );

            if (!reignsErr && reignsData) {
              setTitleHistory(reignsData);
            }

            // 5. 🔥 Obtener Historial de Rivalidades / Feudos
            const { data: feudsData, error: feudsErr } = await supabase
              .from("rivalry_participants")
              .select(
                `
                id,
                side,
                rivalry:rivalry_id (
                  id,
                  type,
                  level,
                  is_active,
                  created_at_week,
                  ends_at_week,
                  rivalry_participants (
                    side,
                    roster:roster_id (
                      wrestlers ( name )
                    )
                  )
                )
              `,
              )
              .eq("roster_id", rosterItemId);

            if (!feudsErr && feudsData) {
              const formattedFeuds = feudsData
                .map((item: any) => item.rivalry)
                .filter(
                  (riv: any) => (riv && riv.save_file_id === saveId) || true,
                );

              setRivalryHistory(formattedFeuds);
            }
          }
        }
      } catch (error: any) {
        console.error("Error cargando detalles del luchador:", error.message);
        Alert.alert("Error", "No se pudo cargar la información del luchador.");
      } finally {
        setLoading(false);
      }
    }

    fetchWrestlerDetails();
  }, [wrestlerId, saveId]);

  // 🤝 Confirmar Contratación desde el Perfil
  const handleConfirmSign = async () => {
    if (!wrestler || !saveId) return;

    const weeksVal = parseInt(contractWeeks) || 0;
    const costVal = parseInt(signingCost) || 0;

    if (weeksVal <= 0) {
      Alert.alert("Atención", "Ingresa una cantidad válida de semanas.");
      return;
    }

    try {
      setActionLoading(true);

      await marketService.signWrestler({
        saveId: saveId,
        wrestler: wrestler,
        contractWeeks: weeksVal,
        signingCost: costVal,
        enableFinances: saveInfo?.enable_finances || false,
        currentBudget: saveInfo?.current_budget || 0,
      });

      Alert.alert(
        "¡Fichaje Completado!",
        `${wrestler.name.toUpperCase()} ahora forma parte activa de tu Roster.`,
      );

      setShowSignModal(false);

      const [updatedRoster, updatedInfo] = await Promise.all([
        supabase
          .from("save_roster")
          .select("*")
          .eq("save_file_id", saveId)
          .eq("wrestler_id", wrestlerId)
          .maybeSingle(),
        marketService.getSaveInfo(saveId),
      ]);

      setSaveRosterInfo(updatedRoster.data || null);
      setSaveInfo(updatedInfo);
    } catch (error: any) {
      Alert.alert(
        "Error en el Fichaje",
        error.message || "No se pudo realizar la contratación.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO PERFIL...</Text>
      </View>
    );
  }

  if (!wrestler) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>LUCHADOR NO ENCONTRADO.</Text>
      </View>
    );
  }

  const isFace = wrestler.crowd === "face";
  const isActiveInRoster = saveRosterInfo && saveRosterInfo.status === "active";

  return (
    <View style={styles.container}>
      {/* Header Superior */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.btnBack}
          activeOpacity={0.8}
        >
          <ArrowLeft size={16} color={brandColor} />
          <Text style={[styles.btnBackText, { color: brandColor }]}>
            VOLVER
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PERFIL DE AGENTE</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Tarjeta Principal de Presentación */}
        <View
          style={[
            styles.profileCard,
            {
              borderColor: isFace
                ? "rgba(16, 185, 129, 0.4)"
                : `${brandColor}50`,
            },
          ]}
        >
          <View style={styles.avatarBorder}>
            {wrestler.image_url ? (
              <Image
                source={{ uri: wrestler.image_url }}
                style={styles.profileAvatar}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <User size={36} color={baseColors.textMuted} />
              </View>
            )}
          </View>

          <Text style={styles.wrestlerName}>{wrestler.name.toUpperCase()}</Text>
          <Text style={styles.wrestlerClass}>
            {wrestler.main_class?.toUpperCase() || "FIGHTER"}
          </Text>

          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.crowdBadge,
                isFace ? styles.faceBadge : styles.heelBadge,
                !isFace && { backgroundColor: `${brandColor}CC` },
              ]}
            >
              {wrestler.crowd?.toUpperCase() || "FACE"}
            </Text>
            <Text style={styles.genderBadge}>
              {wrestler.gender?.toUpperCase() || "MALE"}
            </Text>
            <Text style={styles.statusBadge}>
              {isActiveInRoster
                ? "ACTIVO EN ROSTER"
                : saveRosterInfo
                  ? "LIBERADO"
                  : "AGENTE LIBRE"}
            </Text>
          </View>

          {saveId && !isActiveInRoster && (
            <TouchableOpacity
              style={[styles.btnActionSign, { backgroundColor: brandColor }]}
              onPress={() => {
                setContractWeeks("50");
                setSigningCost("0");
                setShowSignModal(true);
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.btnActionSignText}>CONTRATAR LUCHADOR</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Atributos y Estadísticas */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>ATRIBUTOS Y ESTADÍSTICAS</Text>

          <View style={styles.statRowItem}>
            <Text style={styles.statLabel}>RING SKILL (NIVEL DE LUCHA):</Text>
            <Text style={styles.statValue}>
              {saveRosterInfo?.ring_level || wrestler.ring_level || 50}
            </Text>
          </View>

          <View style={styles.statRowItem}>
            <Text style={styles.statLabel}>MIC SKILL (CARISMA / PROMOS):</Text>
            <Text style={styles.statValue}>
              {saveRosterInfo?.mic || wrestler.mic || 3} / 5
            </Text>
          </View>

          {saveRosterInfo && (
            <>
              <View style={styles.statRowItem}>
                <Text style={styles.statLabel}>
                  RÉCORD (VICTORIAS - DERROTAS):
                </Text>
                <Text style={styles.statValue}>
                  {saveRosterInfo.wins || 0}W - {saveRosterInfo.losses || 0}L
                </Text>
              </View>

              <View style={styles.statRowItem}>
                <Text style={styles.statLabel}>
                  SEMANAS DE CONTRATO RESTANTES:
                </Text>
                <Text style={styles.statValue}>
                  {saveRosterInfo.contract_weeks_left || 0} SEMANAS
                </Text>
              </View>
            </>
          )}
        </View>

        {/* 🏆 HISTORIAL DE TÍTULOS OBTENIDOS */}
        {saveId && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              HISTORIAL DE CAMPEONATOS ({titleHistory.length})
            </Text>

            {titleHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                NO HA GANADO NINGÚN CAMPEONATO EN ESTA PARTIDA.
              </Text>
            ) : (
              titleHistory.map((reign: any, idx: number) => {
                const champ =
                  reign.save_title?.championships || reign.save_title;
                const titleImg = champ?.image_url;

                return (
                  <View
                    key={`reign-${reign.id || idx}`}
                    style={styles.historyItemBox}
                  >
                    <View style={styles.historyTopRow}>
                      {/* Imagen del Título más grande y centrada */}
                      <View style={styles.titleImgContainer}>
                        {titleImg ? (
                          <Image
                            source={{ uri: titleImg }}
                            style={styles.largeTitleImg}
                            resizeMode="contain"
                          />
                        ) : (
                          <Trophy size={28} color="#FFD700" />
                        )}
                      </View>

                      <View style={{ flex: 1, paddingLeft: 10 }}>
                        <View style={styles.reignHeaderSub}>
                          <Text
                            style={[styles.historyResultBadge, styles.badgeWin]}
                          >
                            REINADO #{reign.reign_number}
                          </Text>
                        </View>
                        <Text style={styles.historyDetail}>
                          • GANADO EN: SEMANA {reign.won_week}
                        </Text>
                        <Text style={styles.historyDetail}>
                          {reign.lost_week
                            ? `• PERDIDO EN: SEMANA ${reign.lost_week}`
                            : "• (CAMPEÓN ACTUAL)"}
                        </Text>
                        <Text style={styles.historyRating}>
                          DEFENSAS EXITOSAS: {reign.successful_defenses || 0}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* 🔥 HISTORIAL DE RIVALIDADES / FEUDOS */}
        {saveId && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              HISTORIAL DE RIVALIDADES ({rivalryHistory.length})
            </Text>

            {rivalryHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                NO REGISTRA FEUDOS O RIVALIDADES EN ESTA PARTIDA.
              </Text>
            ) : (
              rivalryHistory.map((riv: any, idx: number) => {
                if (!riv) return null;
                const participantsList = riv.rivalry_participants || [];
                const opponentsNames =
                  participantsList
                    .map((p: any) => {
                      const rObj = Array.isArray(p.roster)
                        ? p.roster[0]
                        : p.roster;
                      const wObj = Array.isArray(rObj?.wrestlers)
                        ? rObj.wrestlers[0]
                        : rObj?.wrestlers;
                      return wObj?.name;
                    })
                    .filter((n: string) => n && n !== wrestler.name)
                    .join(", ")
                    .toUpperCase() || "RIVAL";

                return (
                  <View
                    key={`riv-hist-${riv.id || idx}`}
                    style={styles.historyItemBox}
                  >
                    <View style={styles.historyTopRow}>
                      <Text style={[styles.historyWeek, { color: "#FFF" }]}>
                        CONTRA: {opponentsNames}
                      </Text>
                      <Text
                        style={[
                          styles.historyResultBadge,
                          riv.is_active
                            ? styles.badgeActiveRiv
                            : styles.badgeEndedRiv,
                        ]}
                      >
                        {riv.is_active ? "EN CURSO" : "CONCLUIDO"}
                      </Text>
                    </View>
                    <Text style={styles.historyDetail}>
                      • TIPO: {riv.type?.toUpperCase()} • INTENSIDAD: NIVEL{" "}
                      {riv.level}
                    </Text>
                    <Text style={styles.historyRating}>
                      INICIÓ: SEMANA {riv.created_at_week}{" "}
                      {riv.ends_at_week
                        ? `• TERMINÓ: SEMANA ${riv.ends_at_week}`
                        : ""}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* 📜 HISTORIAL DE COMBATES EN LA PARTIDA */}
        {saveId && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              HISTORIAL DE COMBATES EN LA PARTIDA
            </Text>

            {careerHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                AÚN NO REGISTRA COMBATES O APARICIONES EN ESTA PARTIDA.
              </Text>
            ) : (
              careerHistory.map((item, idx) => {
                const seg = item.segment;
                if (!seg) return null;
                const isMatch = seg.type === "MATCH";
                const won = item.is_winner;

                return (
                  <View
                    key={`history-${item.id || idx}`}
                    style={styles.historyItemBox}
                  >
                    <View style={styles.historyTopRow}>
                      <Text style={styles.historyWeek}>
                        SEMANA {seg.week_number}
                      </Text>
                      <Text
                        style={[
                          styles.historyResultBadge,
                          isMatch
                            ? won
                              ? styles.badgeWin
                              : styles.badgeLoss
                            : styles.badgePromo,
                        ]}
                      >
                        {isMatch ? (won ? "VICTORIA" : "DERROTA") : "PROMO"}
                      </Text>
                    </View>

                    <Text style={styles.historyDetail}>
                      {isMatch
                        ? `${seg.match_details?.match_format_id?.toUpperCase()} • ${seg.match_details?.stipulation_id?.toUpperCase()}`
                        : `TIPO: ${seg.promo_details?.promo_type_id?.toUpperCase()}`}
                    </Text>

                    {seg.rating ? (
                      <Text style={styles.historyRating}>
                        CALIFICACIÓN: ⭐ {seg.rating} ESTRELLAS
                      </Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* ==================== MODAL DE FICHAJE DESDE PERFIL ==================== */}
      <CustomBottomSheet
        visible={showSignModal}
        onClose={() => setShowSignModal(false)}
      >
        <View>
          <Text style={styles.modalTitle}>FICHAR LUCHADOR</Text>
          <Text style={styles.modalSub}>
            CONFIGURA LAS CONDICIONES DEL CONTRATO PARA{" "}
            <Text
              style={{ fontWeight: typography.weights.heavy, color: "#FFF" }}
            >
              {wrestler.name.toUpperCase()}
            </Text>
          </Text>

          <Text style={styles.inputLabel}>SEMANAS DE CONTRATO:</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={contractWeeks}
            onChangeText={setContractWeeks}
            placeholderTextColor={baseColors.textMuted}
          />

          {saveInfo?.enable_finances && (
            <View style={{ marginTop: spacing.sm }}>
              <Text style={styles.inputLabel}>COSTO DEL FICHAJE ($):</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={baseColors.textMuted}
                value={signingCost}
                onChangeText={setSigningCost}
              />
              <Text style={styles.helperText}>
                PRESUPUESTO DISPONIBLE: $
                {(saveInfo?.current_budget || 0).toLocaleString()}
              </Text>
            </View>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowSignModal(false)}
              activeOpacity={0.82}
            >
              <Text style={styles.btnCancelText}>CANCELAR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnSave, { backgroundColor: brandColor }]}
              onPress={handleConfirmSign}
              disabled={actionLoading}
              activeOpacity={0.82}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>CONFIRMAR FICHAJE</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  btnBack: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  btnBackText: {
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  profileCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  avatarBorder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.sm + 2,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    overflow: "hidden",
  },
  profileAvatar: {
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
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    textAlign: "center",
  },
  wrestlerClass: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 1,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: spacing.md,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  crowdBadge: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  faceBadge: { backgroundColor: "rgba(16, 185, 129, 0.85)" },
  heelBadge: { backgroundColor: "rgba(229, 9, 20, 0.85)" },
  genderBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#CCCCCC",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    letterSpacing: 0.8,
  },
  statusBadge: {
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    color: "#FFD700",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.4)",
    letterSpacing: 0.8,
  },
  btnActionSign: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: spacing.md,
  },
  btnActionSignText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  sectionCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.sm + 2,
  },
  statRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  noHistoryText: {
    color: baseColors.textMuted,
    fontStyle: "italic",
    fontSize: 10,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    paddingVertical: spacing.sm,
    letterSpacing: 0.5,
  },
  historyItemBox: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.sm + 2,
    borderRadius: 10,
    marginBottom: spacing.xs + 2,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  historyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  titleImgContainer: {
    width: 65,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  largeTitleImg: {
    width: "100%",
    height: "100%",
  },
  reignHeaderSub: {
    marginBottom: 3,
  },
  historyWeek: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  historyResultBadge: {
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    letterSpacing: 0.5,
    alignSelf: "flex-start",
  },
  badgeWin: { backgroundColor: "rgba(16, 185, 129, 0.2)", color: "#10B981" },
  badgeLoss: { backgroundColor: "rgba(229, 9, 20, 0.2)", color: "#E50914" },
  badgePromo: { backgroundColor: "rgba(0, 122, 255, 0.2)", color: "#007AFF" },
  badgeActiveRiv: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    color: "#10B981",
  },
  badgeEndedRiv: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    color: baseColors.textMuted,
  },
  historyDetail: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.bold,
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  historyRating: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },

  /* MODAL */
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  modalSub: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    marginBottom: spacing.md,
    lineHeight: 18,
    letterSpacing: 0.8,
  },
  inputLabel: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    marginBottom: 6,
    marginTop: spacing.sm,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  helperText: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  btnCancel: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 52,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnCancelText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  btnSave: {
    height: 52,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSaveText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
});
