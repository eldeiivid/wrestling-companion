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
import { supabase } from "../../../lib/supabase";
import { marketService } from "../../../services/marketService";
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";

export default function WrestlerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const wrestlerId = params.id as string;
  const saveId = params.saveId as string;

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
          // 2. Verificar si está en save_roster en esta partida (activo o liberado)
          const { data: rosterData } = await supabase
            .from("save_roster")
            .select("*")
            .eq("save_file_id", saveId)
            .eq("wrestler_id", wrestlerId)
            .maybeSingle();

          setSaveRosterInfo(rosterData || null);
          const rosterItemId = rosterData?.id;

          if (rosterItemId) {
            // 3. 📜 Obtener historial de combates (segment_participants)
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

            // 4. 🏆 Obtener Historial de Títulos Ganados (reigns)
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
              // Filtrar y estructurar las rivalidades de esta partida
              const formattedFeuds = feudsData
                .map((item: any) => item.rivalry)
                .filter(
                  (riv: any) => (riv && riv.save_file_id === saveId) || true,
                ); // Filtrado seguro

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
        "¡Fichaje Completado! 🤝",
        `${wrestler.name} ahora forma parte activa de tu Roster.`,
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
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando perfil...</Text>
      </View>
    );
  }

  if (!wrestler) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Luchador no encontrado.</Text>
      </View>
    );
  }

  const isFace = wrestler.crowd === "face";
  const isActiveInRoster = saveRosterInfo && saveRosterInfo.status === "active";

  return (
    <View style={styles.container}>
      {/* Header Superior */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnBack}>
          <Text style={styles.btnBackText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Perfil del Luchador</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Tarjeta Principal de Presentación */}
        <View style={styles.profileCard}>
          {wrestler.image_url ? (
            <Image
              source={{ uri: wrestler.image_url }}
              style={styles.profileAvatar}
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={{ fontSize: 32 }}>🤼‍♂️</Text>
            </View>
          )}

          <Text style={styles.wrestlerName}>{wrestler.name}</Text>
          <Text style={styles.wrestlerClass}>
            {wrestler.main_class?.toUpperCase() || "FIGHTER"}
          </Text>

          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.crowdBadge,
                isFace ? styles.faceBadge : styles.heelBadge,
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
              style={styles.btnActionSign}
              onPress={() => {
                setContractWeeks("50");
                setSigningCost("0");
                setShowSignModal(true);
              }}
            >
              <Text style={styles.btnActionSignText}>
                🤝 Contratar Luchador
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Atributos y Estadísticas */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Atributos y Estadísticas</Text>

          <View style={styles.statRowItem}>
            <Text style={styles.statLabel}>Ring Skill (Nivel de Lucha):</Text>
            <Text style={styles.statValue}>
              {saveRosterInfo?.ring_level || wrestler.ring_level || 50}
            </Text>
          </View>

          <View style={styles.statRowItem}>
            <Text style={styles.statLabel}>Mic Skill (Carisma / Promos):</Text>
            <Text style={styles.statValue}>
              {saveRosterInfo?.mic || wrestler.mic || 3} / 5
            </Text>
          </View>

          {saveRosterInfo && (
            <>
              <View style={styles.statRowItem}>
                <Text style={styles.statLabel}>
                  Record (Victorias - Derrotas):
                </Text>
                <Text style={styles.statValue}>
                  {saveRosterInfo.wins || 0}W - {saveRosterInfo.losses || 0}L
                </Text>
              </View>

              <View style={styles.statRowItem}>
                <Text style={styles.statLabel}>
                  Semanas de Contrato Restantes:
                </Text>
                <Text style={styles.statValue}>
                  {saveRosterInfo.contract_weeks_left || 0} semanas
                </Text>
              </View>
            </>
          )}
        </View>

        {/* 🏆 HISTORIAL DE TÍTULOS OBTENIDOS */}
        {saveId && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              🏆 Historial de Campeonatos ({titleHistory.length})
            </Text>

            {titleHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                No ha ganado ningún campeonato en esta partida.
              </Text>
            ) : (
              titleHistory.map((reign: any, idx: number) => {
                const champ =
                  reign.save_title?.championships || reign.save_title;
                const titleName = champ?.name || "Campeonato";
                const titleImg = champ?.image_url;

                return (
                  <View
                    key={`reign-${reign.id || idx}`}
                    style={styles.historyItemBox}
                  >
                    <View style={styles.historyTopRow}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                          flex: 1,
                        }}
                      >
                        {titleImg ? (
                          <Image
                            source={{ uri: titleImg }}
                            style={styles.miniTitleImg}
                          />
                        ) : (
                          <Text>🏆</Text>
                        )}
                        <Text style={styles.historyWeek}>{titleName}</Text>
                      </View>
                      <Text style={styles.badgeWin}>
                        Reinado #{reign.reign_number}
                      </Text>
                    </View>
                    <Text style={styles.historyDetail}>
                      • Ganado en: Semana {reign.won_week}{" "}
                      {reign.lost_week
                        ? `• Perdido en: Semana ${reign.lost_week}`
                        : "• (Campeón Actual)"}
                    </Text>
                    <Text style={styles.historyRating}>
                      Defensas exitosas: {reign.successful_defenses || 0}
                    </Text>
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
              🔥 Historial de Rivalidades ({rivalryHistory.length})
            </Text>

            {rivalryHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                No registra feudos o rivalidades en esta partida.
              </Text>
            ) : (
              rivalryHistory.map((riv: any, idx: number) => {
                if (!riv) return null;
                // Encontrar oponentes del bando contrario
                const myPart = riv.rivalry_participants?.find(
                  (p: any) => p.roster?.wrestlers?.name !== wrestler.name,
                );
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
                    .join(", ") || "Rival";

                return (
                  <View
                    key={`riv-hist-${riv.id || idx}`}
                    style={styles.historyItemBox}
                  >
                    <View style={styles.historyTopRow}>
                      <Text style={styles.historyWeek}>
                        Feudo contra: {opponentsNames}
                      </Text>
                      <Text
                        style={[
                          styles.historyResultBadge,
                          riv.is_active ? styles.badgeWin : styles.badgeLoss,
                        ]}
                      >
                        {riv.is_active ? "🟢 ACTIVO" : "🏁 CONCLUIDO"}
                      </Text>
                    </View>
                    <Text style={styles.historyDetail}>
                      • Tipo: {riv.type?.toUpperCase()} • Intensidad Máxima:
                      Nivel {riv.level}
                    </Text>
                    <Text style={styles.historyRating}>
                      Inició: Semana {riv.created_at_week}{" "}
                      {riv.ends_at_week
                        ? `• Terminó: Semana ${riv.ends_at_week}`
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
              📜 Historial de Combates en la Partida
            </Text>

            {careerHistory.length === 0 ? (
              <Text style={styles.noHistoryText}>
                Aún no registra combates o apariciones en esta partida.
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
                        Semana {seg.week_number}
                      </Text>
                      <Text
                        style={[
                          styles.historyResultBadge,
                          won ? styles.badgeWin : styles.badgeLoss,
                        ]}
                      >
                        {isMatch
                          ? won
                            ? "🏆 VICTORIA"
                            : "❌ DERROTA"
                          : "🎤 PROMO"}
                      </Text>
                    </View>

                    <Text style={styles.historyDetail}>
                      {isMatch
                        ? `${seg.match_details?.match_format_id?.toUpperCase()} • ${seg.match_details?.stipulation_id?.toUpperCase()}`
                        : `Tipo: ${seg.promo_details?.promo_type_id?.toUpperCase()}`}
                    </Text>

                    {seg.rating ? (
                      <Text style={styles.historyRating}>
                        Calificación: ⭐ {seg.rating} estrellas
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
          <Text style={styles.modalTitle}>Fichar Luchador</Text>
          <Text style={styles.modalSub}>
            Configura las condiciones del contrato para{" "}
            <Text style={{ fontWeight: "bold", color: "#FFF" }}>
              {wrestler.name}
            </Text>
          </Text>

          <Text style={styles.inputLabel}>Semanas de Contrato:</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={contractWeeks}
            onChangeText={setContractWeeks}
          />

          {saveInfo?.enable_finances && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.inputLabel}>Costo del Fichaje ($):</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#777"
                value={signingCost}
                onChangeText={setSigningCost}
              />
              <Text style={styles.helperText}>
                Presupuesto disponible: $
                {(saveInfo?.current_budget || 0).toLocaleString()}
              </Text>
            </View>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowSignModal(false)}
            >
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnSave}
              onPress={handleConfirmSign}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>Confirmar Fichaje</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", paddingHorizontal: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: { color: "#FFF", marginTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 40,
    marginBottom: 16,
  },
  btnBack: { padding: 4 },
  btnBackText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  profileCard: {
    backgroundColor: "#1E1E1E",
    padding: 20,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#333",
  },
  profileAvatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: "#E50914",
    marginBottom: 12,
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  wrestlerName: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  wrestlerClass: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "600",
    marginVertical: 4,
  },
  badgeRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  crowdBadge: {
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    color: "#FFF",
  },
  faceBadge: { backgroundColor: "#007AFF" },
  heelBadge: { backgroundColor: "#DC3545" },
  genderBadge: {
    backgroundColor: "#2A2A2A",
    color: "#CCC",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  statusBadge: {
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    color: "#FFD700",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  btnActionSign: {
    backgroundColor: "#28A745",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 14,
  },
  btnActionSignText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  sectionCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 12,
  },
  statRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
  },
  statLabel: { color: "#AAA", fontSize: 13 },
  statValue: { color: "#FFF", fontSize: 13, fontWeight: "bold" },
  noHistoryText: {
    color: "#777",
    fontStyle: "italic",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 10,
  },
  historyItemBox: {
    backgroundColor: "#222",
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#E50914",
  },
  historyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  historyWeek: { color: "#FFD700", fontSize: 12, fontWeight: "bold" },
  historyResultBadge: {
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeWin: { backgroundColor: "rgba(40, 167, 69, 0.2)", color: "#28A745" },
  badgeLoss: { backgroundColor: "rgba(229, 9, 20, 0.2)", color: "#E50914" },
  historyDetail: { color: "#CCC", fontSize: 12, marginBottom: 2 },
  historyRating: { color: "#888", fontSize: 11 },
  miniTitleImg: { width: 20, height: 20, resizeMode: "contain" },

  /* MODAL */
  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 6,
    textAlign: "center",
  },
  modalSub: {
    color: "#AAA",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 16,
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    borderRadius: "8",
    padding: 12,
    fontSize: 14,
  },
  helperText: { color: "#4CAF50", fontSize: 11, marginTop: 4 },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
});
