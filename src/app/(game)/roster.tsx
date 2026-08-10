import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import {
  Flame,
  ShoppingBag,
  SlidersHorizontal,
  Search,
  Trophy,
  User,
  Shield,
  Mic,
  Grid,
  List,
} from "lucide-react-native";
import {
  rosterService,
  RosterWrestlerItem,
} from "../../services/rosterService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";
import { supabase } from "../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

type SortOption = "name" | "wins" | "losses" | "ring_level" | "mic";

interface CategoryTab {
  key: SortOption;
  label: string;
}

export default function RosterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  // Estado del brandColor con respaldo y carga desde Supabase si la URL no lo trae
  const [brandColor, setBrandColor] = useState<string>(
    (params.brandColor as string) || DEFAULT_BRAND_COLOR,
  );

  const [loading, setLoading] = useState(true);
  const [roster, setRoster] = useState<RosterWrestlerItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Filtros
  const [filterCrowd, setFilterCrowd] = useState<"all" | "face" | "heel">(
    "all",
  );
  const [filterGender, setFilterGender] = useState<"all" | "male" | "female">(
    "all",
  );
  const [filterRivalry, setFilterRivalry] = useState<
    "all" | "in_rivalry" | "free"
  >("all");
  const [selectedClass, setSelectedClass] = useState<string>("all");

  // Ordenamiento y Modal
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [showFilterModal, setShowFilterModal] = useState(false);

  const loadRoster = useCallback(async () => {
    if (!saveId) return;
    try {
      setLoading(true);
      console.log("🔍 [roster.tsx] Cargando roster para saveId:", saveId);

      // Consultar save_file uniendo brands para obtener el color real de la marca
      const { data: saveFile } = await supabase
        .from("save_files")
        .select(
          `
          brands (
            primary_color
          )
        `,
        )
        .eq("id", saveId)
        .maybeSingle();

      const brandObj = Array.isArray(saveFile?.brands)
        ? saveFile.brands[0]
        : saveFile?.brands;

      const dbBrandColor = brandObj?.primary_color;
      const finalBrandColor =
        dbBrandColor || (params.brandColor as string) || DEFAULT_BRAND_COLOR;

      console.log("🎨 [roster.tsx] BrandColor aplicado:", finalBrandColor);
      setBrandColor(finalBrandColor);

      const data = await rosterService.getFullRoster(saveId);
      setRoster(data);
    } catch (error: any) {
      console.error("Error al cargar datos del roster:", error);
      Alert.alert("Error", "No se pudo cargar el Roster de la partida.");
    } finally {
      setLoading(false);
    }
  }, [saveId, params.brandColor]);

  useFocusEffect(
    useCallback(() => {
      loadRoster();
    }, [loadRoster]),
  );

  const availableClasses = useMemo(() => {
    const classes = new Set<string>();
    roster.forEach((item) => {
      const mainCls = item.main_class || item.wrestlers?.main_class;
      if (mainCls) classes.add(mainCls.toUpperCase());
    });
    return ["all", ...Array.from(classes)];
  }, [roster]);

  const filteredRoster = useMemo(() => {
    let result = roster.filter((item) => {
      const name = item.wrestlers?.name || "";
      const matchesSearch = name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

      const matchesCrowd =
        filterCrowd === "all" || item.crowd?.toLowerCase() === filterCrowd;

      const gender = item.wrestlers?.gender?.toLowerCase() || "male";
      const matchesGender = filterGender === "all" || gender === filterGender;

      const hasRiv = !!item.activeRivalry;
      const matchesRiv =
        filterRivalry === "all" ||
        (filterRivalry === "in_rivalry" && hasRiv) ||
        (filterRivalry === "free" && !hasRiv);

      const wrestlerCls = (
        item.main_class ||
        item.wrestlers?.main_class ||
        ""
      ).toUpperCase();
      const matchesClass =
        selectedClass === "all" || wrestlerCls === selectedClass;

      return (
        matchesSearch &&
        matchesCrowd &&
        matchesGender &&
        matchesRiv &&
        matchesClass
      );
    });

    result.sort((a, b) => {
      if (sortBy === "name") {
        return (a.wrestlers?.name || "").localeCompare(b.wrestlers?.name || "");
      }
      if (sortBy === "wins") return (b.wins || 0) - (a.wins || 0);
      if (sortBy === "losses") return (b.losses || 0) - (a.losses || 0);
      if (sortBy === "ring_level")
        return (b.ring_level || 0) - (a.ring_level || 0);
      if (sortBy === "mic") return (b.mic || 0) - (a.mic || 0);
      return 0;
    });

    return result;
  }, [
    roster,
    searchQuery,
    filterCrowd,
    filterGender,
    filterRivalry,
    selectedClass,
    sortBy,
  ]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO ROSTER...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* BARRA SUPERIOR HUD DE CONTROL */}
      <View style={styles.topBar}>
        <View style={styles.rosterCounterBox}>
          <Text style={styles.subtitle}>
            ROSTER:{" "}
            <Text style={[styles.countText, { color: brandColor }]}>
              {filteredRoster.length}
            </Text>{" "}
            / {roster.length}
          </Text>
        </View>

        <View style={styles.topActionsRight}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: `${brandColor}20`,
                borderColor: `${brandColor}60`,
              },
            ]}
            onPress={() =>
              router.push({
                pathname: "/(game)/rivalries" as any,
                params: { saveId, brandColor },
              })
            }
            activeOpacity={0.8}
          >
            <Flame size={14} color={brandColor} />
            <Text style={[styles.iconBtnText, { color: brandColor }]}>
              FEUDOS
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, styles.btnMarketNav]}
            onPress={() =>
              router.push({
                pathname: "/(game)/market" as any,
                params: { saveId, brandColor },
              })
            }
            activeOpacity={0.8}
          >
            <ShoppingBag size={14} color="#10B981" />
            <Text style={styles.iconBtnText}>MERCADO</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setViewMode(viewMode === "list" ? "grid" : "list")}
            activeOpacity={0.8}
          >
            {viewMode === "list" ? (
              <Grid size={16} color="#FFF" />
            ) : (
              <List size={16} color="#FFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconBtn, styles.btnFilterModal]}
            onPress={() => setShowFilterModal(true)}
            activeOpacity={0.8}
          >
            <SlidersHorizontal size={16} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* BUSCADOR */}
      <View style={styles.searchWrapper}>
        <Search
          size={16}
          color={baseColors.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="BUSCAR LUCHADOR..."
          placeholderTextColor={baseColors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* CHIPS RÁPIDOS */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[
            styles.filterChip,
            filterCrowd === "all" && {
              backgroundColor: brandColor,
              borderColor: brandColor,
            },
          ]}
          onPress={() => setFilterCrowd("all")}
          activeOpacity={0.8}
        >
          <Text style={styles.filterChipText}>TODOS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            styles.faceChip,
            filterCrowd === "face" && styles.faceChipActive,
          ]}
          onPress={() => setFilterCrowd("face")}
          activeOpacity={0.8}
        >
          <Text style={[styles.filterChipText, { color: "#10B981" }]}>
            FACES
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterChip,
            styles.heelChip,
            filterCrowd === "heel" && styles.heelChipActive,
          ]}
          onPress={() => setFilterCrowd("heel")}
          activeOpacity={0.8}
        >
          <Text style={[styles.filterChipText, { color: "#E50914" }]}>
            HEELS
          </Text>
        </TouchableOpacity>
      </View>

      {/* LISTA / GRID DE CROMOS */}
      {filteredRoster.length === 0 ? (
        <View style={styles.emptyContainer}>
          <User
            size={32}
            color={baseColors.textMuted}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyText}>
            NO SE ENCONTRARON LUCHADORES CON LOS FILTROS SELECCIONADOS.
          </Text>
        </View>
      ) : (
        <FlatList
          key={viewMode}
          data={filteredRoster}
          numColumns={viewMode === "grid" ? 2 : 1}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          columnWrapperStyle={viewMode === "grid" ? styles.gridRow : undefined}
          renderItem={({ item }) => {
            const wrestler = item.wrestlers;
            const isFace = item.crowd?.toLowerCase() === "face";
            const mainClass = (
              item.main_class ||
              wrestler?.main_class ||
              "STRIKER"
            ).toUpperCase();

            const beltImg = item.activeTitle?.image_url;

            if (viewMode === "grid") {
              return (
                <TouchableOpacity
                  style={[
                    styles.tradingCard,
                    isFace ? styles.tradingCardFace : styles.tradingCardHeel,
                  ]}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: `/(game)/roster/${item.id}` as any,
                      params: { saveId, brandColor },
                    })
                  }
                >
                  <View style={styles.tradingCardImageFrame}>
                    {wrestler?.image_url ? (
                      <Image
                        source={{ uri: wrestler.image_url }}
                        style={styles.tradingCardImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.tradingCardPlaceholder}>
                        <User size={48} color={baseColors.textMuted} />
                      </View>
                    )}

                    <View style={styles.tradingCardOverlay} />

                    <View
                      style={[
                        styles.crowdTagBadge,
                        isFace ? styles.faceCrowdTag : styles.heelCrowdTag,
                      ]}
                    >
                      <Text style={styles.crowdTagText}>
                        {isFace ? "FACE" : "HEEL"}
                      </Text>
                    </View>

                    <View style={styles.classTagBadge}>
                      <Text style={styles.classTagText} numberOfLines={1}>
                        {mainClass}
                      </Text>
                    </View>

                    {item.activeTitle && (
                      <View style={styles.champRibbonOverlay}>
                        {beltImg ? (
                          <Image
                            source={{ uri: beltImg }}
                            style={styles.beltMiniImg}
                            resizeMode="contain"
                          />
                        ) : (
                          <Trophy size={13} color="#000" />
                        )}
                        <Text style={styles.champRibbonText} numberOfLines={1}>
                          {item.activeTitle.name.toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.tradingCardFooter}>
                    <Text
                      style={styles.tradingCardWrestlerName}
                      numberOfLines={1}
                    >
                      {(wrestler?.name || "DESCONOCIDO").toUpperCase()}
                    </Text>

                    <View style={styles.tradingCardStatsRow}>
                      <View style={styles.statPill}>
                        <Shield size={10} color="#007AFF" />
                        <Text style={styles.statPillVal}>
                          {item.ring_level}
                        </Text>
                      </View>

                      <View style={styles.statPill}>
                        <Mic size={10} color="#FFD700" />
                        <Text style={styles.statPillVal}>{item.mic}</Text>
                      </View>

                      <View style={styles.recordPill}>
                        <Text style={styles.recordPillVal}>
                          {item.wins || 0}W-{item.losses || 0}L
                        </Text>
                      </View>
                    </View>

                    {item.activeRivalry && (
                      <View
                        style={[
                          styles.rivalryRibbon,
                          {
                            backgroundColor: `${brandColor}20`,
                            borderColor: `${brandColor}60`,
                          },
                        ]}
                      >
                        <Flame size={10} color={brandColor} fill={brandColor} />
                        <Text
                          style={[
                            styles.rivalryRibbonText,
                            { color: brandColor },
                          ]}
                          numberOfLines={1}
                        >
                          VS {item.activeRivalry.opponentName.toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                style={[
                  styles.listBarCard,
                  isFace ? styles.listBarCardFace : styles.listBarCardHeel,
                ]}
                activeOpacity={0.85}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/roster/${item.id}` as any,
                    params: { saveId, brandColor },
                  })
                }
              >
                <View style={styles.listAvatarFrame}>
                  {wrestler?.image_url ? (
                    <Image
                      source={{ uri: wrestler.image_url }}
                      style={styles.listAvatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.listAvatarPlaceholder}>
                      <User size={24} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                <View style={styles.listCardInfo}>
                  <View style={styles.listNameRow}>
                    <Text style={styles.listWrestlerName} numberOfLines={1}>
                      {(wrestler?.name || "DESCONOCIDO").toUpperCase()}
                    </Text>

                    <Text
                      style={[
                        styles.crowdTagBadgeList,
                        isFace ? styles.faceCrowdTag : styles.heelCrowdTag,
                      ]}
                    >
                      {isFace ? "FACE" : "HEEL"}
                    </Text>
                  </View>

                  <Text style={styles.listClassText}>
                    {mainClass}{" "}
                    {item.secondary_class
                      ? `/ ${item.secondary_class.toUpperCase()}`
                      : ""}
                  </Text>

                  {item.activeTitle && (
                    <View style={styles.listTitleRow}>
                      {beltImg ? (
                        <Image
                          source={{ uri: beltImg }}
                          style={styles.listBeltImg}
                          resizeMode="contain"
                        />
                      ) : (
                        <Trophy size={13} color="#FFD700" />
                      )}
                      <Text style={styles.listTitleText} numberOfLines={1}>
                        {item.activeTitle.name.toUpperCase()}
                      </Text>
                    </View>
                  )}

                  {item.activeRivalry && (
                    <View style={styles.listRivalryRow}>
                      <Flame size={12} color={brandColor} fill={brandColor} />
                      <Text
                        style={[styles.listRivalryText, { color: brandColor }]}
                        numberOfLines={1}
                      >
                        FEUDO (NV. {item.activeRivalry.level}): VS{" "}
                        {item.activeRivalry.opponentName.toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={styles.listStatsRow}>
                    <View style={styles.statPillList}>
                      <Shield size={10} color="#007AFF" />
                      <Text style={styles.statPillValList}>
                        RING {item.ring_level}
                      </Text>
                    </View>

                    <View style={styles.statPillList}>
                      <Mic size={10} color="#FFD700" />
                      <Text style={styles.statPillValList}>MIC {item.mic}</Text>
                    </View>

                    <View style={styles.recordPillList}>
                      <Text style={styles.recordPillValList}>
                        {item.wins || 0}W - {item.losses || 0}L
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* CUSTOM BOTTOM SHEET FILTROS */}
      <CustomBottomSheet
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
      >
        <Text style={styles.modalTitle}>FILTROS Y ORDENAMIENTO</Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: 400 }}
        >
          <Text style={styles.filterSectionTitle}>ORDENAR POR</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "name", label: "NOMBRE (A-Z)" },
              { id: "ring_level", label: "RING LEVEL" },
              { id: "mic", label: "MICRÓFONO" },
              { id: "wins", label: "MÁS VICTORIAS" },
              { id: "losses", label: "MÁS DERROTAS" },
            ].map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.modalChip,
                  sortBy === s.id && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setSortBy(s.id as SortOption)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalChipText}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterSectionTitle}>GÉNERO</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "all", label: "TODOS" },
              { id: "male", label: "HOMBRES" },
              { id: "female", label: "MUJERES" },
            ].map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[
                  styles.modalChip,
                  filterGender === g.id && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setFilterGender(g.id as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalChipText}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterSectionTitle}>ESTADO DE RIVALIDADES</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "all", label: "TODOS" },
              { id: "in_rivalry", label: "EN RIVALIDAD" },
              { id: "free", label: "DISPONIBLES" },
            ].map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.modalChip,
                  filterRivalry === r.id && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setFilterRivalry(r.id as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalChipText}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterSectionTitle}>CLASE DE LUCHADOR</Text>
          <View style={styles.modalChipsRow}>
            {availableClasses.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.modalChip,
                  selectedClass === c && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setSelectedClass(c)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalChipText}>
                  {c === "all" ? "TODAS" : c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity
          style={[styles.btnCloseModal, { backgroundColor: brandColor }]}
          onPress={() => setShowFilterModal(false)}
          activeOpacity={0.82}
        >
          <Text style={styles.btnCloseText}>APLICAR FILTROS</Text>
        </TouchableOpacity>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  rosterCounterBox: {
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 10,
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  countText: {
    fontWeight: typography.weights.heavy,
  },
  topActionsRight: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  iconBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 4,
  },
  btnMarketNav: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "rgba(16, 185, 129, 0.4)",
  },
  btnFilterModal: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  iconBtnText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: spacing.sm + 2,
    marginBottom: spacing.sm,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  filterRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
    gap: 6,
  },
  filterChip: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  faceChip: {
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  faceChipActive: {
    backgroundColor: "rgba(16, 185, 129, 0.25)",
    borderColor: "#10B981",
  },
  heelChip: {
    borderColor: "rgba(229, 9, 20, 0.3)",
  },
  heelChipActive: {
    backgroundColor: "rgba(229, 9, 20, 0.25)",
    borderColor: "#E50914",
  },
  filterChipText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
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

  /* VISTA GRID */
  gridRow: {
    justifyContent: "space-between",
  },
  tradingCard: {
    width: "48%",
    height: 265,
    backgroundColor: "rgba(16, 16, 22, 0.9)",
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    overflow: "hidden",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  tradingCardFace: {
    borderColor: "rgba(16, 185, 129, 0.5)",
  },
  tradingCardHeel: {
    borderColor: "rgba(229, 9, 20, 0.5)",
  },
  tradingCardImageFrame: {
    flex: 1,
    width: "100%",
    position: "relative",
  },
  tradingCardImg: {
    width: "100%",
    height: "100%",
  },
  tradingCardPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  tradingCardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8, 8, 12, 0.15)",
  },

  crowdTagBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    zIndex: 10,
  },
  crowdTagBadgeList: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  faceCrowdTag: {
    backgroundColor: "rgba(16, 185, 129, 0.85)",
    borderColor: "#10B981",
  },
  heelCrowdTag: {
    backgroundColor: "rgba(229, 9, 20, 0.85)",
    borderColor: "#E50914",
  },
  crowdTagText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  classTagBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    maxWidth: 75,
    zIndex: 10,
  },
  classTagText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  champRibbonOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255, 215, 0, 0.95)",
    paddingVertical: 4,
    paddingHorizontal: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    zIndex: 10,
  },
  beltMiniImg: {
    width: 26,
    height: 16,
  },
  champRibbonText: {
    color: "#000000",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },

  tradingCardFooter: {
    backgroundColor: "rgba(10, 10, 14, 0.95)",
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  tradingCardWrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    textAlign: "center",
    marginBottom: 6,
  },
  tradingCardStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 2,
  },
  statPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 3,
  },
  statPillVal: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },
  recordPill: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  recordPillVal: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
  },
  rivalryRibbon: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  rivalryRibbonText: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },

  /* VISTA LISTA */
  listBarCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.sm + 2,
    borderRadius: 16,
    marginBottom: spacing.xs + 6,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    minHeight: 82,
  },
  listBarCardFace: {
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  listBarCardHeel: {
    borderColor: "rgba(229, 9, 20, 0.35)",
  },
  listAvatarFrame: {
    width: 60,
    height: 60,
    borderRadius: 12,
    overflow: "hidden",
    marginRight: spacing.sm + 2,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  listAvatarImg: {
    width: "100%",
    height: "100%",
  },
  listAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  listCardInfo: {
    flex: 1,
  },
  listNameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listWrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    flex: 1,
  },
  listClassText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    marginVertical: 2,
    letterSpacing: 0.5,
  },
  listTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginVertical: 2,
  },
  listBeltImg: {
    width: 28,
    height: 16,
  },
  listTitleText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  listRivalryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginVertical: 2,
  },
  listRivalryText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  listStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 6,
  },
  statPillList: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 4,
  },
  statPillValList: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: typography.weights.heavy,
  },
  recordPillList: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  recordPillValList: {
    color: baseColors.textMuted,
    fontSize: 14,
    fontWeight: typography.weights.bold,
  },

  /* MODAL BOTTOM SHEET FILTROS */
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.md,
  },
  filterSectionTitle: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    marginTop: spacing.sm + 2,
    marginBottom: spacing.xs + 2,
  },
  modalChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  modalChip: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  modalChipText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  btnCloseModal: {
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
  },
  btnCloseText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.5,
  },
});
