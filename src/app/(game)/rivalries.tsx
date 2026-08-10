import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import {
  Flame,
  Swords,
  Star,
  User,
  Plus,
  X,
  Calendar,
  Clock,
  Shield,
} from "lucide-react-native";
import { rivalryService, Rivalry } from "../../services/rivalryService";
import { gameService, SaveRosterItem } from "../../services/gameService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function RivalriesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [rivalries, setRivalries] = useState<Rivalry[]>([]);
  const [roster, setRoster] = useState<SaveRosterItem[]>([]);
  const [filterActive, setFilterActive] = useState<boolean>(true);

  // Modal: Crear Rivalidad
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [rivalryType, setRivalryType] = useState<"single" | "tag">("single");
  const [selectedSideA, setSelectedSideA] = useState<string[]>([]);
  const [selectedSideB, setSelectedSideB] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  // 🚻 Filtro de Género dentro del Modal de Creación
  const [modalGenderFilter, setModalGenderFilter] = useState<
    "all" | "male" | "female"
  >("all");

  const loadData = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);
      const [rivData, rosterData] = await Promise.all([
        rivalryService.getRivalries(saveId),
        gameService.getSaveRoster(saveId),
      ]);

      setRivalries(rivData);
      setRoster(rosterData);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar las rivalidades.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleSelectWrestler = (rosterId: string, side: "A" | "B") => {
    const max = rivalryType === "single" ? 1 : 2;

    if (side === "A") {
      if (selectedSideA.includes(rosterId)) {
        setSelectedSideA(selectedSideA.filter((id) => id !== rosterId));
      } else {
        if (selectedSideA.length >= max) return;
        setSelectedSideB(selectedSideB.filter((id) => id !== rosterId));
        setSelectedSideA([...selectedSideA, rosterId]);
      }
    } else {
      if (selectedSideB.includes(rosterId)) {
        setSelectedSideB(selectedSideB.filter((id) => id !== rosterId));
      } else {
        if (selectedSideB.length >= max) return;
        setSelectedSideA(selectedSideA.filter((id) => id !== rosterId));
        setSelectedSideB([...selectedSideB, rosterId]);
      }
    }
  };

  const handleCreateRivalry = async () => {
    const required = rivalryType === "single" ? 1 : 2;

    if (
      selectedSideA.length !== required ||
      selectedSideB.length !== required
    ) {
      Alert.alert("Atención", `Selecciona ${required} luchador(es) por bando.`);
      return;
    }

    try {
      setActionLoading(true);
      await rivalryService.createRivalry({
        saveFileId: saveId,
        type: rivalryType,
        level: 1,
        createdWeek: 1,
        sideA: selectedSideA,
        sideB: selectedSideB,
      });

      Alert.alert("Éxito 🔥", "¡Rivalidad creada correctamente!");
      setShowCreateModal(false);
      setSelectedSideA([]);
      setSelectedSideB([]);
      loadData();
    } catch (error: any) {
      Alert.alert("Error", error.message || "No se pudo crear la rivalidad.");
    } finally {
      setActionLoading(false);
    }
  };

  const rosterFilteredForModal = roster.filter((item) => {
    if (modalGenderFilter === "all") return true;
    const gender = item.wrestlers?.gender?.toLowerCase() || "male";
    return gender === modalGenderFilter;
  });

  // Identificar cuál es el ID de la rivalidad principal
  const principalRivalryId = React.useMemo(() => {
    const active = rivalries.filter((r) => r.is_active);
    if (active.length === 0) return null;

    let best = active[0];
    let bestScore = best.level * 10 + parseFloat(best.avgRating || "0");

    for (let i = 1; i < active.length; i++) {
      const score =
        active[i].level * 10 + parseFloat(active[i].avgRating || "0");
      if (score > bestScore) {
        bestScore = score;
        best = active[i];
      }
    }
    return best.id;
  }, [rivalries]);

  // 🔥 Filtrar y ordenar la lista para que el Feudo Principal aparezca PRIMERO
  const filteredRivalries = React.useMemo(() => {
    const result = rivalries.filter((r) => r.is_active === filterActive);

    if (!filterActive) return result; // Si son finalizadas, orden normal

    return result.sort((a, b) => {
      const isAPrincipal = a.id === principalRivalryId;
      const isBPrincipal = b.id === principalRivalryId;

      if (isAPrincipal) return -1; // A va primero
      if (isBPrincipal) return 1; // B va primero
      return 0;
    });
  }, [rivalries, filterActive, principalRivalryId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>CARGANDO RIVALIDADES...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>RIVALIDADES</Text>
          <Text style={styles.subtitle}>
            TOTAL: <Text style={{ color: "#E50914" }}>{rivalries.length}</Text>{" "}
            REGISTRADAS
          </Text>
        </View>

        <TouchableOpacity
          style={styles.btnCreate}
          onPress={() => {
            setSelectedSideA([]);
            setSelectedSideB([]);
            setModalGenderFilter("all");
            setShowCreateModal(true);
          }}
          activeOpacity={0.82}
        >
          <Plus size={14} color="#FFF" />
          <Text style={styles.btnCreateText}>CREAR FEUDO</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, filterActive && styles.tabActive]}
          onPress={() => setFilterActive(true)}
          activeOpacity={0.8}
        >
          <Flame
            size={14}
            color={filterActive ? "#E50914" : baseColors.textMuted}
          />
          <Text style={[styles.tabText, filterActive && styles.tabTextActive]}>
            ACTIVAS
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, !filterActive && styles.tabActive]}
          onPress={() => setFilterActive(false)}
          activeOpacity={0.8}
        >
          <Swords
            size={14}
            color={!filterActive ? "#E50914" : baseColors.textMuted}
          />
          <Text style={[styles.tabText, !filterActive && styles.tabTextActive]}>
            FINALIZADAS
          </Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Rivalidades */}
      {filteredRivalries.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Swords
            size={32}
            color={baseColors.textMuted}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyText}>
            NO HAY RIVALIDADES {filterActive ? "ACTIVAS" : "FINALIZADAS"}.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredRivalries}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            const sideA =
              item.participants?.filter((p) => p.side === "A") || [];
            const sideB =
              item.participants?.filter((p) => p.side === "B") || [];

            const isPrincipal =
              item.id === principalRivalryId && item.is_active;

            const getLevelLabel = (lvl: number) => {
              switch (lvl) {
                case 1:
                  return "CALENTAMIENTO";
                case 2:
                  return "PERSONAL";
                case 3:
                  return "VIOLENTO";
                case 4:
                  return "CLÍMAX / PPV";
                default:
                  return "INTENSO";
              }
            };

            return (
              <TouchableOpacity
                style={[styles.card, isPrincipal && styles.cardPrincipal]}
                activeOpacity={0.85}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/rivalry/${item.id}` as any,
                  })
                }
              >
                {/* Indicador de Rivalidad Principal */}
                {isPrincipal && (
                  <View style={styles.principalBadge}>
                    <Flame size={10} color="#000" fill="#000" />
                    <Text style={styles.principalBadgeText}>
                      FEUDO PRINCIPAL
                    </Text>
                  </View>
                )}

                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.typeBadge}>
                      {item.type === "single" ? "1V1" : "2V2"} • PARTE{" "}
                      {item.rivalry_number || 1}
                    </Text>
                  </View>

                  <View style={styles.cardHeaderRight}>
                    <View style={styles.ratingBox}>
                      <Star size={11} color="#FFD700" fill="#FFD700" />
                      <Text style={styles.ratingStars}>
                        {item.avgRating || "0.0"}
                      </Text>
                    </View>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>
                        NV. {item.level}: {getLevelLabel(item.level)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Enfrentamiento Visual con Imágenes */}
                <View style={styles.vsContainer}>
                  {/* Lado A */}
                  <View style={styles.sideCol}>
                    {sideA.map((p) => {
                      const wrestler = p.save_roster?.wrestlers;
                      return (
                        <View key={p.id} style={styles.wrestlerInfoRow}>
                          <View style={styles.avatarFrame}>
                            {wrestler?.image_url ? (
                              <Image
                                source={{ uri: wrestler.image_url }}
                                style={styles.wrestlerAvatar}
                                resizeMode="cover"
                              />
                            ) : (
                              <View style={styles.avatarPlaceholder}>
                                <User size={16} color={baseColors.textMuted} />
                              </View>
                            )}
                          </View>
                          <Text style={styles.wrestlerText} numberOfLines={1}>
                            {(wrestler?.name || "DESCONOCIDO").toUpperCase()}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.vsBadgeBox}>
                    <Text style={styles.vsText}>VS</Text>
                  </View>

                  {/* Lado B */}
                  <View style={[styles.sideCol, { alignItems: "flex-end" }]}>
                    {sideB.map((p) => {
                      const wrestler = p.save_roster?.wrestlers;
                      return (
                        <View
                          key={p.id}
                          style={[
                            styles.wrestlerInfoRow,
                            { flexDirection: "row-reverse" },
                          ]}
                        >
                          <Text
                            style={[
                              styles.wrestlerText,
                              { textAlign: "right" },
                            ]}
                            numberOfLines={1}
                          >
                            {(wrestler?.name || "DESCONOCIDO").toUpperCase()}
                          </Text>
                          <View style={styles.avatarFrame}>
                            {wrestler?.image_url ? (
                              <Image
                                source={{ uri: wrestler.image_url }}
                                style={styles.wrestlerAvatar}
                                resizeMode="cover"
                              />
                            ) : (
                              <View style={styles.avatarPlaceholder}>
                                <User size={16} color={baseColors.textMuted} />
                              </View>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Footer de Feudo */}
                <View style={styles.cardFooter}>
                  <View style={styles.footerInfoRow}>
                    <Calendar size={10} color={baseColors.textMuted} />
                    <Text style={styles.footerText}>
                      INICIO: SEMANA {item.created_at_week || 1}
                    </Text>
                  </View>
                  <View style={styles.footerInfoRow}>
                    <Clock size={10} color={baseColors.textMuted} />
                    <Text style={styles.footerText}>
                      {item.weeks_active || 0} SEM. ACTIVAS
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* ==================== MODAL: CREAR RIVALIDAD ==================== */}
      <CustomBottomSheet
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      >
        <View style={{ maxHeight: 520 }}>
          <Text style={styles.modalTitle}>INICIAR NUEVO FEUDO</Text>

          {/* Selector de Tipo */}
          <Text style={styles.inputLabel}>TIPO DE ENFRENTAMIENTO:</Text>
          <View style={styles.typeToggleRow}>
            <TouchableOpacity
              style={[
                styles.typeBtn,
                rivalryType === "single" && styles.typeBtnActive,
              ]}
              onPress={() => {
                setRivalryType("single");
                setSelectedSideA([]);
                setSelectedSideB([]);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.typeBtnText}>1 V 1 SINGLE</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeBtn,
                rivalryType === "tag" && styles.typeBtnActive,
              ]}
              onPress={() => {
                setRivalryType("tag");
                setSelectedSideA([]);
                setSelectedSideB([]);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.typeBtnText}>2 V 2 TAG TEAM</Text>
            </TouchableOpacity>
          </View>

          {/* 🚻 Filtro de Género */}
          <Text style={styles.inputLabel}>FILTRAR POR GÉNERO:</Text>
          <View style={styles.genderFilterRow}>
            {[
              { id: "all", label: "TODOS" },
              { id: "male", label: "HOMBRES" },
              { id: "female", label: "MUJERES" },
            ].map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[
                  styles.genderChip,
                  modalGenderFilter === g.id && styles.genderChipActive,
                ]}
                onPress={() => setModalGenderFilter(g.id as any)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.genderChipText,
                    modalGenderFilter === g.id && styles.genderChipTextActive,
                  ]}
                >
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.selectionCounter}>
            LADO A:{" "}
            <Text style={{ color: "#007AFF" }}>{selectedSideA.length}</Text>/
            {rivalryType === "single" ? 1 : 2} | LADO B:{" "}
            <Text style={{ color: "#E50914" }}>{selectedSideB.length}</Text>/
            {rivalryType === "single" ? 1 : 2}
          </Text>

          {/* Lista del Roster en Modal */}
          <ScrollView
            style={styles.rosterSelectionList}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={true}
          >
            {rosterFilteredForModal.length === 0 ? (
              <Text style={styles.emptyRosterText}>
                NO HAY LUCHADORES DISPONIBLES CON ESTE FILTRO.
              </Text>
            ) : (
              rosterFilteredForModal.map((item) => {
                const wrestler = item.wrestlers;
                const name = wrestler?.name || "DESCONOCIDO";
                const imageUrl = wrestler?.image_url;
                const inA = selectedSideA.includes(item.id);
                const inB = selectedSideB.includes(item.id);

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.rosterSelectRow,
                      (inA || inB) && styles.rosterSelectRowSelected,
                    ]}
                  >
                    <View style={styles.rosterSelectInfo}>
                      <View style={styles.modalAvatarFrame}>
                        {imageUrl ? (
                          <Image
                            source={{ uri: imageUrl }}
                            style={styles.modalAvatar}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.modalAvatarPlaceholder}>
                            <User size={16} color={baseColors.textMuted} />
                          </View>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rosterSelectName} numberOfLines={1}>
                          {name.toUpperCase()}
                        </Text>
                        <Text style={styles.rosterSelectClass}>
                          {(wrestler?.main_class || "STRIKER").toUpperCase()}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.selectBtns}>
                      <TouchableOpacity
                        style={[
                          styles.sideSelectBtn,
                          inA && styles.sideAActive,
                        ]}
                        onPress={() => handleSelectWrestler(item.id, "A")}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.sideBtnText,
                            inA && styles.sideBtnTextActive,
                          ]}
                        >
                          LADO A
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.sideSelectBtn,
                          inB && styles.sideBActive,
                        ]}
                        onPress={() => handleSelectWrestler(item.id, "B")}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.sideBtnText,
                            inB && styles.sideBActive,
                          ]}
                        >
                          LADO B
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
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
              style={styles.btnSave}
              onPress={handleCreateRivalry}
              disabled={actionLoading}
              activeOpacity={0.82}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>CREAR FEUDO</Text>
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 10,
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginTop: 2,
  },
  btnCreate: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: DEFAULT_BRAND_COLOR,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  btnCreateText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  tabRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: "rgba(229, 9, 20, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.5)",
  },
  tabText: {
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1,
  },

  /* Card Rivalidad Enriquecida */
  card: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(229, 9, 20, 0.35)",
    shadowColor: "#E50914",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  cardPrincipal: {
    borderColor: "rgba(255, 215, 0, 0.6)",
    backgroundColor: "rgba(20, 20, 14, 0.9)",
    shadowColor: "#FFD700",
    shadowOpacity: 0.3,
  },
  principalBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFD700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: spacing.sm,
  },
  principalBadgeText: {
    color: "#000000",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  typeBadge: {
    color: "#E50914",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
  },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  ratingStars: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },
  levelBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  levelText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  vsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  sideCol: {
    flex: 1,
    gap: 6,
  },
  wrestlerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarFrame: {
    width: 36,
    height: 44,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  wrestlerAvatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  wrestlerText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    flex: 1,
    letterSpacing: 0.5,
  },
  vsBadgeBox: {
    paddingHorizontal: 6,
  },
  vsText: {
    color: "rgba(255, 255, 255, 0.35)",
    fontWeight: typography.weights.heavy,
    fontSize: 12,
    letterSpacing: 1.5,
  },

  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    paddingTop: spacing.xs + 2,
  },
  footerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
  },

  /* MODAL CREAR MEJORADO */
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.md,
    textAlign: "center",
  },
  inputLabel: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    marginBottom: 6,
    marginTop: spacing.sm,
    letterSpacing: 1,
  },
  typeToggleRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: spacing.sm,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  typeBtnActive: {
    backgroundColor: "rgba(229, 9, 20, 0.3)",
    borderColor: "#E50914",
  },
  typeBtnText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1,
  },

  genderFilterRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
    gap: 6,
  },
  genderChip: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  genderChipActive: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
  genderChipText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  genderChipTextActive: {
    color: "#FFFFFF",
  },

  selectionCounter: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    textAlign: "center",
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
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  rosterSelectRowSelected: {
    backgroundColor: "rgba(229, 9, 20, 0.12)",
    borderColor: "rgba(229, 9, 20, 0.4)",
  },
  rosterSelectInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  modalAvatarFrame: {
    width: 38,
    height: 46,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  modalAvatar: {
    width: "100%",
    height: "100%",
  },
  modalAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  rosterSelectName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  rosterSelectClass: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
  selectBtns: {
    flexDirection: "row",
    gap: 6,
  },
  sideSelectBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  sideAActive: {
    backgroundColor: "rgba(0, 122, 255, 0.3)",
    borderColor: "#007AFF",
  },
  sideBActive: {
    backgroundColor: "rgba(229, 9, 20, 0.3)",
    borderColor: "#E50914",
  },
  sideBtnText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  sideBtnTextActive: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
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
    backgroundColor: DEFAULT_BRAND_COLOR,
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
