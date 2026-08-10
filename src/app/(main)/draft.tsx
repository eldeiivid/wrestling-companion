import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Search,
  X,
  Plus,
  Trash2,
  ChevronRight,
  ArrowLeft,
  User,
  Star,
  Mic,
  SlidersHorizontal,
} from "lucide-react-native";
import {
  gameService,
  Wrestler,
  SaveRosterItem,
} from "../../services/gameService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

const PAGE_SIZE = 10;

export default function DraftScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [availableWrestlers, setAvailableWrestlers] = useState<Wrestler[]>([]);
  const [draftedRoster, setDraftedRoster] = useState<SaveRosterItem[]>([]);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingTab, setViewingTab] = useState<"available" | "drafted">(
    "available",
  );
  const [selectedGender, setSelectedGender] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  // Paginación
  const [displayLimit, setDisplayLimit] = useState(PAGE_SIZE);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const loadDraftData = useCallback(async () => {
    if (!saveId) return;
    try {
      setLoading(true);
      const [allWrestlers, currentRoster] = await Promise.all([
        gameService.getAllWrestlers(),
        gameService.getSaveRoster(saveId),
      ]);

      setAvailableWrestlers(allWrestlers);
      setDraftedRoster(currentRoster);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar los datos del Draft.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useEffect(() => {
    loadDraftData();
  }, [loadDraftData]);

  // Reiniciar límite de paginación al cambiar filtros
  useEffect(() => {
    setDisplayLimit(PAGE_SIZE);
  }, [searchQuery, viewingTab, selectedGender, selectedStatus, selectedClass]);

  const isDrafted = (wrestlerId: number) => {
    return draftedRoster.some((item) => item.wrestler_id === wrestlerId);
  };

  const handleDraft = async (wrestler: Wrestler) => {
    try {
      await gameService.draftWrestlerToSave(saveId, wrestler);
      loadDraftData();
    } catch (error: any) {
      Alert.alert("Error al draftear", error.message);
    }
  };

  const handleUndraft = async (wrestlerId: number) => {
    const item = draftedRoster.find((r) => r.wrestler_id === wrestlerId);
    if (!item) return;

    try {
      await gameService.removeWrestlerFromSave(item.id);
      loadDraftData();
    } catch (error: any) {
      Alert.alert("Error al remover", error.message);
    }
  };

  // Filtrado de luchadores
  const filteredWrestlers = useMemo(() => {
    return availableWrestlers.filter((w) => {
      const drafted = isDrafted(w.id);
      if (viewingTab === "drafted" && !drafted) return false;
      if (viewingTab === "available" && drafted) return false;

      if (
        searchQuery.trim() &&
        !w.name.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      if (
        selectedGender !== "all" &&
        w.gender?.toLowerCase() !== selectedGender.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedStatus !== "all" &&
        (w as any).status?.toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedClass !== "all" &&
        w.main_class?.toLowerCase() !== selectedClass.toLowerCase()
      ) {
        return false;
      }

      return true;
    });
  }, [
    availableWrestlers,
    draftedRoster,
    viewingTab,
    searchQuery,
    selectedGender,
    selectedStatus,
    selectedClass,
  ]);

  // Lista paginada para rendimiento (10 en 10)
  const paginatedWrestlers = useMemo(() => {
    return filteredWrestlers.slice(0, displayLimit);
  }, [filteredWrestlers, displayLimit]);

  const handleLoadMore = () => {
    if (displayLimit < filteredWrestlers.length) {
      setDisplayLimit((prev) => prev + PAGE_SIZE);
    }
  };

  const handleFinishDraft = () => {
    if (draftedRoster.length === 0) {
      Alert.alert(
        "ATENCIÓN",
        "Debes draftear al menos 1 luchador para continuar.",
      );
      return;
    }
    Alert.alert(
      "¡DRAFT COMPLETADO!",
      `Has drafteado ${draftedRoster.length} luchadores para tu Roster. Pasemos a elegir los Títulos Oficiales.`,
      [
        {
          text: "IR A TÍTULOS",
          onPress: () =>
            router.push({ pathname: "/titles" as any, params: { saveId } }),
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={DEFAULT_BRAND_COLOR} />
        <Text style={styles.loadingText}>CARGANDO CATÁLOGO DEL DRAFT...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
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

        <Text style={styles.headerTitle}>SALA DE DRAFT</Text>

        <View style={styles.rosterBadge}>
          <Text style={styles.rosterBadgeText}>
            ROSTER: {draftedRoster.length}
          </Text>
        </View>
      </View>

      {/* PESTAÑAS DRAFT / MI ROSTER */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            viewingTab === "available" && styles.activeTab,
          ]}
          onPress={() => setViewingTab("available")}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabText,
              viewingTab === "available" && styles.activeTabText,
            ]}
          >
            DISPONIBLES ({availableWrestlers.length - draftedRoster.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            viewingTab === "drafted" && styles.activeTab,
          ]}
          onPress={() => setViewingTab("drafted")}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabText,
              viewingTab === "drafted" && styles.activeTabText,
            ]}
          >
            MI ROSTER ({draftedRoster.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* BUSCADOR Y BOTÓN DESPLEGABLE DE FILTROS */}
      <View style={styles.filterSection}>
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchWrapper,
              isSearchFocused && styles.searchWrapperFocused,
            ]}
          >
            <Search
              size={18}
              color={
                isSearchFocused ? DEFAULT_BRAND_COLOR : baseColors.textMuted
              }
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="BUSCAR LUCHADOR..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={16} color="rgba(255,255,255,0.5)" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              showFilters && styles.filterToggleBtnActive,
            ]}
            onPress={() => setShowFilters(!showFilters)}
            activeOpacity={0.8}
          >
            <SlidersHorizontal size={18} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* PANEL DE FILTROS EN COLUMNA GLASSMÓRFICO */}
        {showFilters && (
          <View style={styles.filterColumnPanel}>
            {/* Filtro Género */}
            <View style={styles.filterBlock}>
              <Text style={styles.filterBlockTitle}>GÉNERO</Text>
              <View style={styles.segmentedRow}>
                {[
                  { key: "all", label: "TODOS" },
                  { key: "male", label: "HOMBRES" },
                  { key: "female", label: "MUJERES" },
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

            {/* Filtro Estatus */}
            <View style={styles.filterBlock}>
              <Text style={styles.filterBlockTitle}>ESTATUS</Text>
              <View style={styles.segmentedRow}>
                {[
                  { key: "all", label: "TODOS" },
                  { key: "active", label: "ACTIVO" },
                  { key: "legend", label: "LEYENDA" },
                  { key: "local", label: "LOCAL" },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.key}
                    style={[
                      styles.segmentedBtn,
                      selectedStatus === s.key && styles.segmentedBtnActive,
                    ]}
                    onPress={() => setSelectedStatus(s.key)}
                  >
                    <Text
                      style={[
                        styles.segmentedText,
                        selectedStatus === s.key && styles.segmentedTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Filtro Clase */}
            <View style={styles.filterBlock}>
              <Text style={styles.filterBlockTitle}>CLASE TÉCNICA</Text>
              <View style={styles.gridClassRow}>
                {[
                  { key: "all", label: "TODAS" },
                  { key: "striker", label: "STRIKER" },
                  { key: "powerhouse", label: "POWERHOUSE" },
                  { key: "specialist", label: "SPECIALIST" },
                  { key: "giant", label: "GIANT" },
                  { key: "cruiserweight", label: "CRUISERWEIGHT" },
                ].map((c) => (
                  <TouchableOpacity
                    key={c.key}
                    style={[
                      styles.classBtn,
                      selectedClass === c.key && styles.segmentedBtnActive,
                    ]}
                    onPress={() => setSelectedClass(c.key)}
                  >
                    <Text
                      style={[
                        styles.segmentedText,
                        selectedClass === c.key && styles.segmentedTextActive,
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}
      </View>

      {/* GRID DE CROMOS DE LUCHADORES */}
      <FlatList
        data={paginatedWrestlers}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={
          displayLimit < filteredWrestlers.length ? (
            <View style={styles.loadMoreFooter}>
              <ActivityIndicator size="small" color={DEFAULT_BRAND_COLOR} />
              <Text style={styles.loadMoreText}>
                CARGANDO MÁS LUCHADORES...
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <User
              size={40}
              color={baseColors.textMuted}
              style={{ marginBottom: spacing.xs }}
            />
            <Text style={styles.emptyTitle}>SIN RESULTADOS</Text>
            <Text style={styles.emptySubtitle}>
              No se encontraron luchadores con los filtros actuales.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const drafted = isDrafted(item.id);
          const isFace = item.crowd?.toLowerCase() === "face";

          return (
            <View style={styles.wrestlerCard}>
              {/* Imagen Grande de Fondo */}
              <View style={styles.cardImageContainer}>
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.cardImagePlaceholder}>
                    <User size={52} color={baseColors.textMuted} />
                  </View>
                )}

                {/* Capa de degradado oscuro */}
                <View style={styles.cardOverlay} />

                {/* Badge Alineación (Face/Heel Neón) */}
                <View
                  style={[
                    styles.crowdBadge,
                    { backgroundColor: isFace ? "#007AFF" : "#E50914" },
                  ]}
                >
                  <Text style={styles.crowdBadgeText}>
                    {item.crowd ? item.crowd.toUpperCase() : "FACE"}
                  </Text>
                </View>
              </View>

              {/* Información Ampliada del Luchador */}
              <View style={styles.cardDetails}>
                <Text style={styles.wrestlerName} numberOfLines={1}>
                  {item.name.toUpperCase()}
                </Text>

                <Text style={styles.wrestlerClass} numberOfLines={1}>
                  {item.main_class ? item.main_class.toUpperCase() : "LUCHADOR"}
                </Text>

                {/* Stats de Ring y Mic */}
                <View style={styles.statsRow}>
                  <View style={styles.statBadge}>
                    <Star size={11} color="#FFD700" />
                    <Text style={styles.statText}>
                      RING {item.ring_level || 10}
                    </Text>
                  </View>

                  <View style={styles.statBadge}>
                    <Mic size={11} color="#00F0FF" />
                    <Text style={styles.statText}>MIC {item.mic || 3}</Text>
                  </View>
                </View>

                {/* Botón CTA Draftear / Remover */}
                {drafted ? (
                  <TouchableOpacity
                    style={styles.undraftButton}
                    onPress={() => handleUndraft(item.id)}
                    activeOpacity={0.8}
                  >
                    <Trash2 size={14} color="#FFF" style={{ marginRight: 4 }} />
                    <Text style={styles.buttonActionText}>REMOVER</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.draftButton}
                    onPress={() => handleDraft(item)}
                    activeOpacity={0.8}
                  >
                    <Plus size={14} color="#FFF" style={{ marginRight: 4 }} />
                    <Text style={styles.buttonActionText}>DRAFTEAR</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* BOTÓN INFERIOR FINALIZAR DRAFT */}
      <TouchableOpacity
        style={styles.finishButton}
        onPress={handleFinishDraft}
        activeOpacity={0.82}
      >
        <Text style={styles.finishButtonText}>FINALIZAR DRAFT</Text>
        <ChevronRight size={18} color="#FFF" />
      </TouchableOpacity>
    </KeyboardAvoidingView>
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
    borderBottomColor: "rgba(229, 9, 20, 0.35)",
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
  rosterBadge: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  rosterBadgeText: {
    color: DEFAULT_BRAND_COLOR,
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1.2,
  },

  /* PESTAÑAS DRAFT / MI ROSTER GLASSMÓRFICAS */
  tabContainer: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  activeTab: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderColor: DEFAULT_BRAND_COLOR,
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  tabText: {
    color: "rgba(255, 255, 255, 0.5)",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  activeTabText: {
    color: "#FFFFFF",
  },

  /* BUSCADOR Y FILTROS */
  filterSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    marginBottom: spacing.xs,
  },
  searchRow: {
    flexDirection: "row",
    gap: spacing.xs + 2,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: spacing.md,
    height: 48,
  },
  searchWrapperFocused: {
    borderColor: DEFAULT_BRAND_COLOR,
    backgroundColor: "rgba(229, 9, 20, 0.08)",
  },
  searchInput: {
    flex: 1,
    color: "#FFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.semibold,
  },
  filterToggleBtn: {
    width: 48,
    height: 48,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  filterToggleBtnActive: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderColor: DEFAULT_BRAND_COLOR,
  },

  /* PANEL DE FILTROS GLASSMÓRFICO */
  filterColumnPanel: {
    backgroundColor: "rgba(16, 16, 22, 0.9)",
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginTop: spacing.sm,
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
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  segmentedBtnActive: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderColor: DEFAULT_BRAND_COLOR,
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
  gridClassRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  classBtn: {
    width: "48.5%",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },

  /* GRID DE CROMOS DE LUCHADORES */
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 20,
  },
  gridRow: {
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  wrestlerCard: {
    width: "48%",
    height: 275, // Cromos altos tipo tarjeta de intercambio
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    position: "relative",
    justifyContent: "flex-end",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  cardImageContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  cardImagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8, 8, 12, 0.65)",
  },
  crowdBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  crowdBadgeText: {
    color: "#FFF",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  cardDetails: {
    padding: spacing.md - 2,
    zIndex: 10,
  },
  wrestlerName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    color: "#FFF",
    letterSpacing: 0.8,
  },
  wrestlerClass: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    color: DEFAULT_BRAND_COLOR,
    letterSpacing: 1,
    marginBottom: 6,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.xs + 2,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 4,
  },
  statText: {
    color: "#FFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  draftButton: {
    backgroundColor: "#10B981", // Verde Neón Épico
    paddingVertical: 9,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  undraftButton: {
    backgroundColor: "#E50914", // Rojo Neón Remover
    paddingVertical: 9,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#E50914",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonActionText: {
    color: "#FFF",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1.2,
  },

  /* FOOTER PAGINACIÓN */
  loadMoreFooter: {
    paddingVertical: spacing.md,
    alignItems: "center",
    gap: 6,
  },
  loadMoreText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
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

  /* BOTÓN INFERIOR FINALIZAR CIBER-CTA */
  finishButton: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    height: 52,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  finishButtonText: {
    color: "#FFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 1,
    letterSpacing: 1.5,
  },
});
