import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Check,
  Award,
  ChevronRight,
  User,
  Plus,
  X,
  Trophy,
} from "lucide-react-native";
import {
  gameService,
  Championship,
  SaveRosterItem,
} from "../../services/gameService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function TitlesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [championships, setChampionships] = useState<Championship[]>([]);
  const [draftedRoster, setDraftedRoster] = useState<SaveRosterItem[]>([]);

  // Selección de títulos y campeones
  const [selectedTitles, setSelectedTitles] = useState<{
    [key: number]: boolean;
  }>({});
  const [assignedChampions, setAssignedChampions] = useState<{
    [key: number]: string | null;
  }>({});

  // Filtros
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedGender, setSelectedGender] = useState<string>("all");

  const loadData = useCallback(async () => {
    if (!saveId) return;
    try {
      setLoading(true);
      const [titlesData, rosterData] = await Promise.all([
        gameService.getAllChampionships(),
        gameService.getSaveRoster(saveId),
      ]);

      setChampionships(titlesData || []);
      setDraftedRoster(rosterData || []);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar los títulos ni el roster.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Toggle de selección
  const toggleSelectTitle = (championshipId: number) => {
    setSelectedTitles((prev) => {
      const nextState = { ...prev, [championshipId]: !prev[championshipId] };
      if (!nextState[championshipId]) {
        setAssignedChampions((prevChamps) => {
          const updated = { ...prevChamps };
          delete updated[championshipId];
          return updated;
        });
      }
      return nextState;
    });
  };

  // Asignar primer campeón
  const handleSelectChampion = (
    championshipId: number,
    rosterItemId: string | null,
  ) => {
    setAssignedChampions((prev) => ({
      ...prev,
      [championshipId]: rosterItemId,
    }));
  };

  // Filtrado de títulos
  const filteredChampionships = useMemo(() => {
    return championships.filter((title) => {
      const titleCategory = (title.category || title.type || "").toLowerCase();
      const titleGender = (title.gender || "").toLowerCase();

      // Categoría
      if (selectedCategory !== "all") {
        if (selectedCategory === "world" && !titleCategory.includes("world"))
          return false;
        if (
          selectedCategory === "midcard" &&
          !titleCategory.includes("midcard") &&
          !titleCategory.includes("intercontinental") &&
          !titleCategory.includes("us")
        )
          return false;
        if (selectedCategory === "tag team" && !titleCategory.includes("tag"))
          return false;
      }

      // Género
      if (selectedGender !== "all" && titleGender !== selectedGender) {
        return false;
      }

      return true;
    });
  }, [championships, selectedCategory, selectedGender]);

  // Guardar y continuar
  const handleSaveTitles = async () => {
    const selectedIds = Object.keys(selectedTitles).filter(
      (id) => selectedTitles[Number(id)],
    );

    if (selectedIds.length === 0) {
      Alert.alert("ATENCIÓN", "Selecciona al menos 1 título para tu marca.");
      return;
    }

    setSubmitting(true);
    try {
      for (const idStr of selectedIds) {
        const champId = Number(idStr);
        const champObj = championships.find((c) => c.id === champId);
        const championRosterId = assignedChampions[champId] || null;

        if (champObj) {
          await gameService.addChampionshipToSave({
            saveId,
            championship: champObj,
            championRosterId,
          });
        }
      }

      Alert.alert(
        "¡UNIVERSO CONFIGURADO!",
        "Tus títulos han sido activados correctamente. ¡Bienvenido a tu Manager Dashboard!",
        [
          {
            text: "IR AL DASHBOARD",
            onPress: () =>
              router.replace({
                pathname: "/(game)/dashboard" as any,
                params: { saveId },
              }),
          },
        ],
      );
    } catch (error: any) {
      Alert.alert("Error guardando títulos", error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>CARGANDO TÍTULOS OFICIALES...</Text>
      </View>
    );
  }

  const selectedCount = Object.values(selectedTitles).filter(Boolean).length;

  return (
    <View style={styles.container}>
      {/* BARRA SUPERIOR DE NAVEGACIÓN CIBER-HUD */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color="#FFF" />
          <Text style={styles.backButtonText}>VOLVER</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>TÍTULOS DE LA MARCA</Text>

        <View style={styles.titleBadge}>
          <Text style={styles.titleBadgeText}>ACTIVOS: {selectedCount}</Text>
        </View>
      </View>

      {/* PANEL DE FILTROS GLASSMÓRFICO */}
      <View style={styles.filterSection}>
        <View style={styles.filterBlock}>
          <Text style={styles.filterBlockTitle}>CATEGORÍA DE CAMPEONATO</Text>
          <View style={styles.segmentedRow}>
            {[
              { key: "all", label: "TODOS" },
              { key: "world", label: "WORLD" },
              { key: "midcard", label: "MIDCARD" },
              { key: "tag team", label: "TAG TEAM" },
            ].map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.segmentedBtn,
                  selectedCategory === cat.key && styles.segmentedBtnActive,
                ]}
                onPress={() => setSelectedCategory(cat.key)}
              >
                <Text
                  style={[
                    styles.segmentedText,
                    selectedCategory === cat.key && styles.segmentedTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Filtro Género */}
        <View style={styles.filterBlock}>
          <Text style={styles.filterBlockTitle}>DIVISIÓN / GÉNERO</Text>
          <View style={styles.segmentedRow}>
            {[
              { key: "all", label: "TODOS" },
              { key: "male", label: "MASCULINO" },
              { key: "female", label: "FEMENINO" },
            ].map((g) => (
              <TouchableOpacity
                key={g.key}
                style={[
                  styles.segmentedBtn,
                  selectedGender === g.key && styles.segmentedBtnActive,
                ]}
                onPress={() => setSelectedGender(g.key)}
              >
                <Text
                  style={[
                    styles.segmentedText,
                    selectedGender === g.key && styles.segmentedTextActive,
                  ]}
                >
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* LISTA DE TÍTULOS DE LA MARCA */}
      <FlatList
        data={filteredChampionships}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Trophy
              size={40}
              color={baseColors.textMuted}
              style={{ marginBottom: spacing.xs }}
            />
            <Text style={styles.emptyTitle}>SIN TÍTULOS ENCONTRADOS</Text>
            <Text style={styles.emptySubtitle}>
              No hay campeonatos disponibles con los filtros actuales.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isSelected = !!selectedTitles[item.id];
          const selectedChampId = assignedChampions[item.id] || null;

          const categoryText = (
            item.category ||
            item.type ||
            "OFICIAL"
          ).toUpperCase();
          const genderText = (item.gender || "GENERAL").toUpperCase();

          // Filtrado de candidatos a campeón según género
          const titleGender = item.gender?.toLowerCase();
          const eligibleRoster = draftedRoster.filter((rosterItem) => {
            const wrestlerGender = rosterItem.wrestlers?.gender?.toLowerCase();

            if (
              !titleGender ||
              titleGender === "general" ||
              titleGender === "neutral"
            ) {
              return true;
            }

            return wrestlerGender === titleGender;
          });

          return (
            <View
              style={[styles.titleCard, isSelected && styles.titleCardSelected]}
            >
              {/* ÁREA SUPERIOR DE LA TARJETA */}
              <TouchableOpacity
                style={styles.cardHeaderArea}
                onPress={() => toggleSelectTitle(item.id)}
                activeOpacity={0.85}
              >
                {/* Checkbox circular de activación */}
                <View
                  style={[
                    styles.checkCircle,
                    isSelected && styles.checkCircleActive,
                  ]}
                >
                  {isSelected ? (
                    <Check size={14} color="#000" />
                  ) : (
                    <Plus size={14} color="rgba(255, 255, 255, 0.5)" />
                  )}
                </View>

                {/* Foto del Cinturón */}
                <View style={styles.beltFrame}>
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.beltImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Trophy size={42} color={baseColors.textMuted} />
                  )}
                </View>

                {/* Datos del Título */}
                <View style={styles.titleInfo}>
                  <Text style={styles.titleName} numberOfLines={2}>
                    {item.name.toUpperCase()}
                  </Text>

                  <View style={styles.metaBadgeRow}>
                    <View style={styles.categoryBadge}>
                      <Text style={styles.categoryBadgeText}>
                        {categoryText}
                      </Text>
                    </View>

                    <Text style={styles.genderTag}>{genderText}</Text>

                    {item.is_mitb && (
                      <View style={styles.mitbBadge}>
                        <Text style={styles.mitbBadgeText}>MITB</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>

              {/* SECCIÓN DESPLEGABLE: ELEGIR CAMPEÓN INAUGURAL */}
              {isSelected && (
                <View style={styles.championSelectorBlock}>
                  <View style={styles.championHeaderRow}>
                    <Award size={14} color="#FFD700" />
                    <Text style={styles.championSelectorTitle}>
                      ASIGNAR PRIMER CAMPEÓN INICIAL
                    </Text>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.championsScroll}
                  >
                    {/* Opción Vacante */}
                    <TouchableOpacity
                      style={[
                        styles.champChip,
                        selectedChampId === null && styles.champChipActive,
                      ]}
                      onPress={() => handleSelectChampion(item.id, null)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.vacantAvatar}>
                        <X size={12} color="rgba(255,255,255,0.7)" />
                      </View>
                      <Text
                        style={[
                          styles.champChipText,
                          selectedChampId === null &&
                            styles.champChipTextActive,
                        ]}
                      >
                        VACANTE
                      </Text>
                    </TouchableOpacity>

                    {/* Lista de Candidates */}
                    {eligibleRoster.map((rosterItem) => {
                      const isActive = selectedChampId === rosterItem.id;
                      const wrestlerName =
                        rosterItem.wrestlers?.name || "LUCHADOR";
                      const wrestlerImg = rosterItem.wrestlers?.image_url;

                      return (
                        <TouchableOpacity
                          key={rosterItem.id}
                          style={[
                            styles.champChip,
                            isActive && styles.champChipActive,
                          ]}
                          onPress={() =>
                            handleSelectChampion(item.id, rosterItem.id)
                          }
                          activeOpacity={0.8}
                        >
                          {wrestlerImg ? (
                            <Image
                              source={{ uri: wrestlerImg }}
                              style={styles.champChipAvatar}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.champChipPlaceholder}>
                              <User size={12} color={baseColors.textMuted} />
                            </View>
                          )}
                          <Text
                            style={[
                              styles.champChipText,
                              isActive && styles.champChipTextActive,
                            ]}
                            numberOfLines={1}
                          >
                            {wrestlerName.toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* BOTÓN INFERIOR DE ACCIÓN PRINCIPAL CIBER-GLOW */}
      <TouchableOpacity
        style={[styles.finishButton, submitting && styles.buttonDisabled]}
        onPress={handleSaveTitles}
        disabled={submitting}
        activeOpacity={0.82}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <View style={styles.finishButtonInner}>
            <Text style={styles.finishButtonText}>
              FINALIZAR Y COMENZAR UNIVERSO
            </Text>
            <ChevronRight size={18} color="#FFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginTop: spacing.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1.5,
    borderBottomColor: "rgba(255, 215, 0, 0.35)", // Borde Dorado
    backgroundColor: "rgba(10, 10, 14, 0.75)",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  backButtonText: {
    color: "#FFF",
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
  headerTitle: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 2.5,
  },
  titleBadge: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  titleBadgeText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1.2,
  },

  /* FILTROS EN COLUMNA GLASSMÓRFICOS */
  filterSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  filterBlock: {
    gap: 4,
  },
  filterBlockTitle: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1.2,
  },
  segmentedRow: {
    flexDirection: "row",
    gap: 6,
  },
  segmentedBtn: {
    flex: 1,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  segmentedBtnActive: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderColor: DEFAULT_BRAND_COLOR,
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  segmentedText: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  segmentedTextActive: {
    color: "#FFF",
  },

  /* TARJETAS GLASSMÓRFICAS DE CINTURONES */
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 20,
  },
  titleCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  titleCardSelected: {
    borderColor: "#FFD700",
    backgroundColor: "rgba(28, 24, 14, 0.9)",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  cardHeaderArea: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.md,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  checkCircleActive: {
    backgroundColor: "#FFD700",
    borderColor: "#FFD700",
  },
  beltFrame: {
    width: 100,
    height: 70,
    justifyContent: "center",
    alignItems: "center",
  },
  beltImage: {
    width: "100%",
    height: "100%",
  },
  titleInfo: {
    flex: 1,
  },
  titleName: {
    fontSize: typography.sizes.md - 1,
    fontWeight: typography.weights.heavy,
    color: "#FFF",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  metaBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  categoryBadge: {
    backgroundColor: "rgba(255, 215, 0, 0.12)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.4)",
  },
  categoryBadgeText: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  genderTag: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
  },
  mitbBadge: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  mitbBadgeText: {
    color: "#FFF",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* BLOQUE SELECTOR DE CAMPEÓN INAUGURAL */
  championSelectorBlock: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
  },
  championHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.xs + 2,
  },
  championSelectorTitle: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    color: "#FFD700",
    letterSpacing: 1.2,
  },
  championsScroll: {
    gap: spacing.xs + 2,
    paddingVertical: 4,
  },
  champChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 6,
  },
  champChipActive: {
    backgroundColor: "#10B981", // Verde Victoria
    borderColor: "#10B981",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  champChipAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  champChipPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  vacantAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  champChipText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: "rgba(255, 255, 255, 0.6)",
    letterSpacing: 0.8,
  },
  champChipTextActive: {
    color: "#FFFFFF",
  },

  /* ESTADO VACÍO */
  emptyContainer: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: "center",
    marginVertical: spacing.xl,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: typography.sizes.xs,
    color: baseColors.textMuted,
    textAlign: "center",
    letterSpacing: 0.5,
  },

  /* BOTÓN INFERIOR FINALIZAR CIBER-GLOW */
  finishButton: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    height: 52,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  finishButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  finishButtonText: {
    color: "#FFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 1,
    letterSpacing: 1.5,
  },
});
