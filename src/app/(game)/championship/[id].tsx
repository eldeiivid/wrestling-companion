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
  championshipService,
  SaveTitle,
  TitleReign,
} from "../../../services/championshipService";
import { gameService, SaveRosterItem } from "../../../services/gameService";
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";
import { supabase } from "../../../lib/supabase";

export default function ChampionshipDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState<SaveTitle | null>(null);
  const [reigns, setReigns] = useState<TitleReign[]>([]);
  const [roster, setRoster] = useState<SaveRosterItem[]>([]);
  const [currentWeek, setCurrentWeek] = useState<number>(1);

  // Modal para Coronar Campeón
  const [showCrownModal, setShowCreateModal] = useState(false);
  const [selectedChampion1, setSelectedChampion1] = useState<string | null>(
    null,
  );
  const [selectedChampion2, setSelectedChampion2] = useState<string | null>(
    null,
  );
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTitleData = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      const [titleData, reignsData] = await Promise.all([
        championshipService.getSaveTitleById(id),
        championshipService.getTitleReigns(id),
      ]);

      setTitle(titleData);
      setReigns(reignsData);

      // Cargar roster y semana actual de la partida
      if (titleData?.save_file_id) {
        const rosterData = await gameService.getSaveRoster(
          titleData.save_file_id,
        );
        setRoster(rosterData);

        // Obtener semana actual directamente desde save_files
        const { data: saveFileData } = await supabase
          .from("save_files")
          .select("current_week")
          .eq("id", titleData.save_file_id)
          .single();

        if (saveFileData?.current_week) {
          setCurrentWeek(saveFileData.current_week);
        }
      }
    } catch (error: any) {
      console.error("Error cargando campeonato:", error.message);
      Alert.alert("Error", "No se pudo obtener el detalle del campeonato.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTitleData();
  }, [fetchTitleData]);

  // Manejar selección de campeones en el modal
  const handleSelectWrestler = (rosterId: string) => {
    const isTag =
      title?.type?.toLowerCase().includes("tag") ||
      title?.championships?.type?.toLowerCase().includes("tag");

    if (!isTag) {
      setSelectedChampion1(rosterId === selectedChampion1 ? null : rosterId);
    } else {
      if (selectedChampion1 === rosterId) {
        setSelectedChampion1(null);
      } else if (selectedChampion2 === rosterId) {
        setSelectedChampion2(null);
      } else if (!selectedChampion1) {
        setSelectedChampion1(rosterId);
      } else if (!selectedChampion2) {
        setSelectedChampion2(rosterId);
      }
    }
  };

  // Confirmar Coronación de Nuevo Campeón
  const handleConfirmCrown = async () => {
    if (!title || !selectedChampion1) {
      Alert.alert("Atención", "Selecciona al menos un luchador.");
      return;
    }

    try {
      setActionLoading(true);

      await championshipService.crownChampion({
        saveTitleId: title.id,
        saveFileId: title.save_file_id,
        championId: selectedChampion1,
        champion2Id: selectedChampion2,
        currentWeek: currentWeek, // 👈 Usamos la semana dinámicamente
      });

      Alert.alert(
        "¡Nuevo Campeón! 🏆",
        "El título ha sido otorgado con éxito.",
      );
      setShowCreateModal(false);
      setSelectedChampion1(null);
      setSelectedChampion2(null);
      fetchTitleData();
    } catch (error: any) {
      Alert.alert("Error", error.message || "No se pudo coronar al campeón.");
    } finally {
      setActionLoading(false);
    }
  };

  // Dejar Título Vacante
  const handleVacateTitle = () => {
    if (!title) return;

    Alert.alert(
      "⚠️ Dejar Vacante",
      "¿Estás seguro de despojar del título al campeón actual?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, Dejar Vacante",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await championshipService.vacateTitle(title.id, currentWeek); // 👈 Usamos la semana dinámicamente
              fetchTitleData();
            } catch (error: any) {
              Alert.alert("Error", "No se pudo dejar el título vacante.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando título...</Text>
      </View>
    );
  }

  if (!title) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF" }}>Campeonato no encontrado.</Text>
      </View>
    );
  }

  const beltImage = title.championships?.image_url;
  const champion1 = title.holder?.wrestlers;
  const champion2 = title.holder_2?.wrestlers;
  const isTag =
    title.type?.toLowerCase().includes("tag") ||
    title.championships?.type?.toLowerCase().includes("tag");

  // NORMALIZACIÓN ROBUSTA DE GÉNERO
  const normalizeGender = (g?: string): "male" | "female" | "unisex" => {
    if (!g) return "unisex";
    const clean = String(g).toLowerCase().trim();
    if (["female", "women", "f", "femenino", "mujer"].includes(clean))
      return "female";
    if (["male", "men", "m", "masculino", "hombre"].includes(clean))
      return "male";
    return "unisex";
  };

  const rawTitleGender = title.championships?.gender || (title as any).gender;
  const titleGender = normalizeGender(rawTitleGender);

  // FILTRADO ROBUSTO POR GÉNERO CON FALLBACK SI QUEDA VACÍO
  let availableRoster = roster.filter((item) => {
    if (titleGender === "unisex") return true;

    const wrestlerGender = normalizeGender(item.wrestlers?.gender);
    if (wrestlerGender === "unisex") return true;

    return wrestlerGender === titleGender;
  });

  if (availableRoster.length === 0 && roster.length > 0) {
    availableRoster = roster;
  }

  // CÁLCULO DE RÉCORDS HISTÓRICOS
  const recordDefenses = reigns.reduce(
    (max, r) => (r.successful_defenses > max ? r.successful_defenses : max),
    title.current_defenses || 0,
  );

  const recordWeeks = reigns.reduce((max, r) => {
    if (r.lost_week && r.won_week) {
      const length = r.lost_week - r.won_week;
      return length > max ? length : max;
    }
    return max;
  }, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Botón Volver */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>← Volver a Campeonatos</Text>
      </TouchableOpacity>

      {/* HERO CARD DEL CINTURÓN */}
      <View style={styles.heroCard}>
        {beltImage ? (
          <Image
            source={{ uri: beltImage }}
            style={styles.heroBeltImage}
            resizeMode="contain"
          />
        ) : (
          <Text style={{ fontSize: 60 }}>🏆</Text>
        )}
        <Text style={styles.titleName}>{title.name}</Text>
        <Text style={styles.titleType}>{title.type?.toUpperCase()}</Text>
      </View>

      {/* CAMPEÓN ACTUAL */}
      <Text style={styles.sectionTitle}>Campeón Actual</Text>
      <View style={styles.champCard}>
        {champion1 ? (
          <View style={{ width: "100%" }}>
            <View style={styles.champContent}>
              <View style={styles.avatarContainer}>
                {champion1.image_url ? (
                  <Image
                    source={{ uri: champion1.image_url }}
                    style={styles.champAvatar}
                  />
                ) : (
                  <View style={styles.champAvatarPlaceholder}>
                    <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                  </View>
                )}
                {champion2 ? (
                  champion2.image_url ? (
                    <Image
                      source={{ uri: champion2.image_url }}
                      style={[styles.champAvatar, styles.secondAvatarOffset]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.champAvatarPlaceholder,
                        styles.secondAvatarOffset,
                      ]}
                    >
                      <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                    </View>
                  )
                ) : null}
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.champName}>
                  {champion1.name}
                  {champion2 ? ` & ${champion2.name}` : ""}
                </Text>

                <Text style={styles.champSub}>
                  Campeón desde la semana {title.won_in_week}
                </Text>

                <View style={styles.defenseBadge}>
                  <Text style={styles.defenseBadgeText}>
                    🛡️ {title.current_defenses} Defensas Exitosas
                  </Text>
                </View>
              </View>
            </View>

            {/* Opción de Dejar Vacante */}
            <TouchableOpacity
              style={styles.btnVacate}
              onPress={handleVacateTitle}
              disabled={actionLoading}
            >
              <Text style={styles.btnVacateText}>⚠️ Dejar Título Vacante</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.vacantContainer}>
            <Text style={styles.vacantLarge}>
              ⚠️ Este título se encuentra VACANTE
            </Text>

            <TouchableOpacity
              style={styles.btnCrown}
              onPress={() => {
                setSelectedChampion1(null);
                setSelectedChampion2(null);
                setShowCreateModal(true);
              }}
            >
              <Text style={styles.btnCrownText}>🏆 Coronar Campeón</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* RÉCORDS HISTÓRICOS */}
      <Text style={styles.sectionTitle}>Récords del Campeonato</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Récord de Defensas</Text>
          <Text style={styles.statValue}>🛡️ {recordDefenses}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Reinado más largo</Text>
          <Text style={styles.statValue}>
            {recordWeeks > 0 ? `${recordWeeks} sem.` : "En curso"}
          </Text>
        </View>
      </View>

      {/* HISTORIAL DE REINADOS */}
      <Text style={styles.sectionTitle}>
        Historial de Reinados ({reigns.length})
      </Text>
      {reigns.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aún no hay reinados registrados pasados.
          </Text>
        </View>
      ) : (
        reigns.map((reign) => {
          const c1 = reign.champion?.wrestlers;
          const c2 = reign.champion_2?.wrestlers;

          return (
            <View key={reign.id} style={styles.reignRow}>
              <View style={styles.reignBadgeNumber}>
                <Text style={styles.reignNumberText}>
                  #{reign.reign_number}
                </Text>
              </View>

              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.reignChampName}>
                  {c1?.name || "Desconocido"}
                  {c2 ? ` & ${c2.name}` : ""}
                </Text>
                <Text style={styles.reignWeeksText}>
                  Semana {reign.won_week} -{" "}
                  {reign.lost_week ? `Semana ${reign.lost_week}` : "Actual"}
                </Text>
              </View>

              <Text style={styles.reignDefensesText}>
                🛡️ {reign.successful_defenses}
              </Text>
            </View>
          );
        })
      )}

      {/* MODAL: CORONAR CAMPEÓN */}
      <CustomBottomSheet
        visible={showCrownModal}
        onClose={() => setShowCreateModal(false)}
      >
        <View style={{ maxHeight: 420 }}>
          <Text style={styles.modalTitle}>Asignar Nuevo Campeón</Text>
          <Text style={styles.modalSub}>
            {isTag
              ? "Selecciona los 2 luchadores de la pareja:"
              : "Selecciona al luchador que ganará el título:"}
          </Text>

          <ScrollView
            style={styles.rosterSelectionList}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={true}
          >
            {availableRoster.length === 0 ? (
              <Text
                style={{
                  color: "#AAA",
                  textAlign: "center",
                  marginVertical: 10,
                }}
              >
                No hay luchadores disponibles en tu roster.
              </Text>
            ) : (
              availableRoster.map((item) => {
                const name = item.wrestlers?.name || "Desconocido";
                const isSelected1 = selectedChampion1 === item.id;
                const isSelected2 = selectedChampion2 === item.id;
                const isSelected = isSelected1 || isSelected2;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.rosterSelectRow,
                      isSelected && styles.rosterRowSelected,
                    ]}
                    onPress={() => handleSelectWrestler(item.id)}
                  >
                    <Text style={styles.rosterSelectName}>{name}</Text>
                    {isSelected && (
                      <Text style={styles.selectedBadgeText}>
                        {isSelected1 ? "Campeón 1" : "Campeón 2"}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowCreateModal(false)}
            >
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnSave}
              onPress={handleConfirmCrown}
              disabled={actionLoading || availableRoster.length === 0}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>Confirmar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CustomBottomSheet>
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

  heroCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  heroBeltImage: { width: 140, height: 90, marginBottom: 10 },
  titleName: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
  },
  titleType: {
    color: "#E50914",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 4,
  },

  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 10,
  },

  champCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  champContent: { flexDirection: "row", alignItems: "center" },
  avatarContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  champAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#1E1E1E",
  },
  secondAvatarOffset: {
    marginLeft: -20,
  },
  champAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1E1E1E",
  },
  champName: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  champSub: { color: "#888", fontSize: 11, marginTop: 2 },
  defenseBadge: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  defenseBadgeText: { color: "#4CAF50", fontSize: 11, fontWeight: "bold" },

  vacantContainer: { alignItems: "center", paddingVertical: 10 },
  vacantLarge: {
    color: "#FF9800",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  btnCrown: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnCrownText: { color: "#000", fontWeight: "bold", fontSize: 13 },

  btnVacate: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
    alignItems: "center",
  },
  btnVacateText: { color: "#E50914", fontSize: 11, fontWeight: "bold" },

  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statBox: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  statLabel: { color: "#888", fontSize: 11 },
  statValue: { color: "#FFF", fontSize: 16, fontWeight: "bold", marginTop: 4 },

  emptyBox: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  emptyText: { color: "#777", fontSize: 13 },

  reignRow: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  reignBadgeNumber: {
    backgroundColor: "#2A2A2A",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  reignNumberText: { color: "#E50914", fontWeight: "bold", fontSize: 12 },
  reignChampName: { color: "#FFF", fontSize: 14, fontWeight: "bold" },
  reignWeeksText: { color: "#777", fontSize: 11, marginTop: 2 },
  reignDefensesText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },

  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
    textAlign: "center",
  },
  modalSub: {
    color: "#AAA",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 14,
  },
  rosterSelectionList: { maxHeight: 250, marginBottom: 16 },
  rosterSelectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#2A2A2A",
    borderRadius: 8,
    marginBottom: 6,
  },
  rosterRowSelected: {
    backgroundColor: "#2E7D32",
  },
  rosterSelectName: { color: "#FFF", fontSize: 14, fontWeight: "bold" },
  selectedBadgeText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
});
