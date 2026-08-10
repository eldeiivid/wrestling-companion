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
  Trophy,
  Shield,
  Clock,
  User,
  Award,
  AlertTriangle,
  Crown,
  CheckCircle2,
} from "lucide-react-native";
import {
  championshipService,
  SaveTitle,
  TitleReign,
} from "../../../services/championshipService";
import { gameService, SaveRosterItem } from "../../../services/gameService";
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";
import { supabase } from "../../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function ChampionshipDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = params.id as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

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
        currentWeek: currentWeek,
      });

      Alert.alert("¡Nuevo Campeón!", "El título ha sido otorgado con éxito.");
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
      "DEJAR TÍTULO VACANTE",
      "¿ESTÁS SEGURO DE QUE DESEAS DESPOJAR DEL TÍTULO AL CAMPEÓN ACTUAL?",
      [
        { text: "CANCELAR", style: "cancel" },
        {
          text: "SÍ, DEJAR VACANTE",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await championshipService.vacateTitle(title.id, currentWeek);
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
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO CAMPEONATO...</Text>
      </View>
    );
  }

  if (!title) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF", fontWeight: typography.weights.heavy }}>
          CAMPEONATO NO ENCONTRADO.
        </Text>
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
        <ArrowLeft size={16} color={brandColor} />
        <Text style={[styles.backButtonText, { color: brandColor }]}>
          VOLVER A CAMPEONATOS
        </Text>
      </TouchableOpacity>

      {/* HERO CARD DEL CINTURÓN */}
      <View style={styles.heroCard}>
        <View style={styles.heroBeltFrame}>
          {beltImage ? (
            <Image
              source={{ uri: beltImage }}
              style={styles.heroBeltImage}
              resizeMode="contain"
            />
          ) : (
            <Trophy size={64} color="#FFD700" />
          )}
        </View>
        <Text style={styles.titleName}>{title.name.toUpperCase()}</Text>
        <Text style={[styles.titleType, { color: brandColor }]}>
          {title.type?.toUpperCase()}
        </Text>
      </View>

      {/* CAMPEÓN ACTUAL */}
      <Text style={styles.sectionTitle}>CAMPEÓN ACTUAL</Text>
      <View style={styles.champCard}>
        {champion1 ? (
          <View style={{ width: "100%" }}>
            <View style={styles.champContent}>
              <View style={styles.avatarContainer}>
                <View style={styles.championAvatarFrame}>
                  {champion1.image_url ? (
                    <Image
                      source={{ uri: champion1.image_url }}
                      style={styles.champAvatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.champAvatarPlaceholder}>
                      <User size={24} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                {champion2 && (
                  <View
                    style={[
                      styles.championAvatarFrame,
                      styles.secondAvatarOffset,
                    ]}
                  >
                    {champion2.image_url ? (
                      <Image
                        source={{ uri: champion2.image_url }}
                        style={styles.champAvatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.champAvatarPlaceholder}>
                        <User size={24} color={baseColors.textMuted} />
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.champName} numberOfLines={2}>
                  {champion1.name.toUpperCase()}
                  {champion2 ? ` & ${champion2.name.toUpperCase()}` : ""}
                </Text>

                <Text style={styles.champSub}>
                  CAMPEÓN DESDE LA SEMANA {title.won_in_week}
                </Text>

                <View style={styles.defenseBadge}>
                  <Shield size={10} color="#10B981" />
                  <Text style={styles.defenseBadgeText}>
                    {title.current_defenses} DEFENSAS EXITOSAS
                  </Text>
                </View>
              </View>
            </View>

            {/* Opción de Dejar Vacante */}
            <TouchableOpacity
              style={styles.btnVacate}
              onPress={handleVacateTitle}
              disabled={actionLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.btnVacateText}>DEJAR TÍTULO VACANTE</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.vacantContainer}>
            <AlertTriangle
              size={32}
              color="#FF9800"
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.vacantLarge}>
              ESTE TÍTULO SE ENCUENTRA VACANTE
            </Text>

            <TouchableOpacity
              style={[styles.btnCrown, { backgroundColor: brandColor }]}
              onPress={() => {
                setSelectedChampion1(null);
                setSelectedChampion2(null);
                setShowCreateModal(true);
              }}
              activeOpacity={0.82}
            >
              <Crown size={16} color="#FFF" />
              <Text style={styles.btnCrownText}>CORONAR CAMPEÓN</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* RÉCORDS HISTÓRICOS */}
      <Text style={styles.sectionTitle}>RÉCORDS DEL CAMPEONATO</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Shield size={16} color="#10B981" />
          <Text style={styles.statValue}>{recordDefenses}</Text>
          <Text style={styles.statLabel}>RÉCORD DE DEFENSAS</Text>
        </View>

        <View style={styles.statBox}>
          <Clock size={16} color="#007AFF" />
          <Text style={styles.statValue}>
            {recordWeeks > 0 ? `${recordWeeks} SEM.` : "EN CURSO"}
          </Text>
          <Text style={styles.statLabel}>REINADO MÁS LARGO</Text>
        </View>
      </View>

      {/* HISTORIAL DE REINADOS */}
      <Text style={styles.sectionTitle}>
        HISTORIAL DE REINADOS ({reigns.length})
      </Text>
      {reigns.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            AÚN NO HAY REINADOS REGISTRADOS PASADOS.
          </Text>
        </View>
      ) : (
        reigns.map((reign) => {
          const c1 = reign.champion?.wrestlers;
          const c2 = reign.champion_2?.wrestlers;

          return (
            <View key={reign.id} style={styles.reignRow}>
              <View
                style={[
                  styles.reignBadgeNumber,
                  {
                    backgroundColor: `${brandColor}25`,
                    borderColor: `${brandColor}60`,
                  },
                ]}
              >
                <Text style={[styles.reignNumberText, { color: brandColor }]}>
                  #{reign.reign_number}
                </Text>
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.reignChampName} numberOfLines={1}>
                  {(c1?.name || "DESCONOCIDO").toUpperCase()}
                  {c2 ? ` & ${c2.name.toUpperCase()}` : ""}
                </Text>
                <Text style={styles.reignWeeksText}>
                  SEMANA {reign.won_week} -{" "}
                  {reign.lost_week ? `SEMANA ${reign.lost_week}` : "ACTUAL"}
                </Text>
              </View>

              <View style={styles.reignDefensePill}>
                <Shield size={10} color="#10B981" />
                <Text style={styles.reignDefensesText}>
                  {reign.successful_defenses}
                </Text>
              </View>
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
          <Text style={styles.modalTitle}>ASIGNAR NUEVO CAMPEÓN</Text>
          <Text style={styles.modalSub}>
            {isTag
              ? "SELECCIONA LOS 2 LUCHADORES DE LA PAREJA:"
              : "SELECCIONA AL LUCHADOR QUE GANARÁ EL TÍTULO:"}
          </Text>

          <ScrollView
            style={styles.rosterSelectionList}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={true}
          >
            {availableRoster.length === 0 ? (
              <Text style={styles.emptyRosterText}>
                NO HAY LUCHADORES DISPONIBLES EN TU ROSTER.
              </Text>
            ) : (
              availableRoster.map((item) => {
                const name = (
                  item.wrestlers?.name || "DESCONOCIDO"
                ).toUpperCase();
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
                    activeOpacity={0.8}
                  >
                    <Text style={styles.rosterSelectName}>{name}</Text>
                    {isSelected && (
                      <View style={styles.selectedBadgeRow}>
                        <CheckCircle2 size={12} color="#10B981" />
                        <Text style={styles.selectedBadgeText}>
                          {isSelected1 ? "CAMPEÓN 1" : "CAMPEÓN 2"}
                        </Text>
                      </View>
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
              activeOpacity={0.82}
            >
              <Text style={styles.btnCancelText}>CANCELAR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnSave, { backgroundColor: brandColor }]}
              onPress={handleConfirmCrown}
              disabled={actionLoading || availableRoster.length === 0}
              activeOpacity={0.82}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>CONFIRMAR</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CustomBottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 30,
  },
  center: {
    flex: 1,
    backgroundColor: "#121212",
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
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },

  /* HERO CARD CINTURÓN */
  heroCard: {
    backgroundColor: "rgba(16, 16, 22, 0.88)",
    borderRadius: 18,
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.4)",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  heroBeltFrame: {
    width: 180,
    height: 110,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  heroBeltImage: {
    width: "100%",
    height: "100%",
  },
  titleName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1.5,
  },
  titleType: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
    letterSpacing: 1.2,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  /* CAMPEÓN ACTUAL */
  champCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  champContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  championAvatarFrame: {
    width: 64,
    height: 76,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.6)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  champAvatar: {
    width: "100%",
    height: "100%",
  },
  secondAvatarOffset: {
    marginLeft: -24,
    borderColor: "rgba(0, 122, 255, 0.6)",
  },
  champAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  champName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  champSub: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 0.6,
  },
  defenseBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    alignSelf: "flex-start",
    marginTop: spacing.xs,
    gap: 4,
  },
  defenseBadgeText: {
    color: "#10B981",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  vacantContainer: {
    alignItems: "center",
    paddingVertical: spacing.lg,
  },
  vacantLarge: {
    color: "#FF9800",
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    marginBottom: spacing.md,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
  btnCrown: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnCrownText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },

  btnVacate: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
  },
  btnVacateText: {
    color: "#E50914",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* RÉCORDS */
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
    gap: 4,
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginTop: 2,
  },

  emptyBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* HISTORIAL DE REINADOS */
  reignRow: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    padding: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs + 4,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  reignBadgeNumber: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  reignNumberText: {
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  reignChampName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  reignWeeksText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  reignDefensePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    gap: 4,
  },
  reignDefensesText: {
    color: "#10B981",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  /* MODAL CORONAR */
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
  rosterSelectionList: {
    maxHeight: 240,
    marginBottom: spacing.md,
  },
  emptyRosterText: {
    color: baseColors.textMuted,
    textAlign: "center",
    marginVertical: spacing.lg,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  rosterSelectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.sm + 2,
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    borderRadius: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  rosterRowSelected: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderColor: "#10B981",
  },
  rosterSelectName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  selectedBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  selectedBadgeText: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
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
