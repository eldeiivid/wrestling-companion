import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
  ImageBackground,
  Animated,
  Easing,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Plus,
  Trash2,
  ArrowRight,
  FolderOpen,
  User,
  Trophy,
  Users,
  DollarSign,
  Play,
  X,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import {
  gameService,
  SaveFile,
  SavePreviewData,
} from "../../services/gameService";
import CustomBottomSheet from "@/components/ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

// Componente para Partícula Individual
function SparkParticle({
  color,
  initialX,
  initialY,
  delay,
  duration,
  size,
}: {
  color: string;
  initialX: number;
  initialY: number;
  delay: number;
  duration: number;
  size: number;
}) {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();

    return () => animation.stop();
  }, [delay, duration, floatAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -40],
  });

  const opacity = floatAnim.interpolate({
    inputRange: [0, 0.3, 0.7, 1],
    outputRange: [0, 0.8, 0.6, 0],
  });

  const scale = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 1.2, 0.4],
  });

  return (
    <Animated.View
      style={[
        styles.spark,
        {
          left: `${initialX}%`,
          top: `${initialY}%`,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          shadowColor: color,
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    />
  );
}

// Capa de Chispas / Sparks Flotantes de Arena
function SparksOverlay({ color }: { color: string }) {
  const particles = [
    { x: 10, y: 70, delay: 0, duration: 2800, size: 4 },
    { x: 25, y: 80, delay: 600, duration: 3200, size: 3 },
    { x: 40, y: 65, delay: 1200, duration: 2500, size: 5 },
    { x: 55, y: 75, delay: 300, duration: 3000, size: 3 },
    { x: 70, y: 85, delay: 900, duration: 2700, size: 4 },
    { x: 82, y: 60, delay: 1500, duration: 3100, size: 5 },
  ];

  return (
    <View style={styles.sparksContainer} pointerEvents="none">
      {particles.map((p, index) => (
        <SparkParticle
          key={index}
          color={color}
          initialX={p.x}
          initialY={p.y}
          delay={p.delay}
          duration={p.duration}
          size={p.size}
        />
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [saveFiles, setSaveFiles] = useState<SaveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Estados del Modal Preview
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedSave, setSelectedSave] = useState<SaveFile | null>(null);
  const [previewData, setPreviewData] = useState<SavePreviewData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const fetchSaveFiles = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const files = await gameService.getUserSaveFiles(user.id);
      setSaveFiles(files);
    } catch (error: any) {
      console.error("Error cargando partidas:", error);
      Alert.alert("Error", "No se pudieron cargar tus partidas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSaveFiles();
  }, [fetchSaveFiles]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSaveFiles();
  };

  const handleOpenPreview = async (save: SaveFile) => {
    setSelectedSave(save);
    setPreviewVisible(true);
    setLoadingPreview(true);

    try {
      const data = await gameService.getSavePreviewData(save.id);
      setPreviewData(data);
    } catch (error) {
      console.error("Error cargando preview:", error);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmEnterSave = (saveId: string) => {
    setPreviewVisible(false);
    router.push({
      pathname: "/(game)/dashboard" as any,
      params: { saveId },
    });
  };

  const handleDeleteSave = (saveId: string, saveName: string) => {
    Alert.alert(
      "ELIMINAR UNIVERSO",
      `¿Deseas eliminar permanentemente "${saveName}"?`,
      [
        { text: "CANCELAR", style: "cancel" },
        {
          text: "ELIMINAR",
          style: "destructive",
          onPress: async () => {
            try {
              await gameService.deleteSaveFile(saveId);
              setSaveFiles((prev) => prev.filter((s) => s.id !== saveId));
              if (selectedSave?.id === saveId) {
                setPreviewVisible(false);
              }
            } catch (error: any) {
              Alert.alert("Error", "No se pudo eliminar la partida.");
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={DEFAULT_BRAND_COLOR} />
      </View>
    );
  }

  const brandAccentColor =
    selectedSave?.brands?.primary_color || DEFAULT_BRAND_COLOR;

  // Campeón Mundial Masculino
  const maleWorldTitle = previewData?.titles.find(
    (t) =>
      t.type?.toLowerCase().includes("world") &&
      t.championships?.gender?.toLowerCase() === "male",
  );

  // Campeona Mundial Femenina
  const femaleWorldTitle = previewData?.titles.find(
    (t) =>
      t.type?.toLowerCase().includes("world") &&
      t.championships?.gender?.toLowerCase() === "female",
  );

  return (
    <View style={styles.container}>
      {/* Título de la sección HUD */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>UNIVERSOS GUARDADOS</Text>
      </View>

      {/* Lista de Partidas */}
      {saveFiles.length === 0 ? (
        <View style={styles.emptyCard}>
          <FolderOpen
            size={40}
            color={baseColors.textMuted}
            style={{ marginBottom: spacing.xs }}
          />
          <Text style={styles.emptyTitle}>SIN UNIVERSOS ACTIVOS</Text>
          <Text style={styles.emptySubtitle}>
            Crea tu primer universo para tomar el control de tu marca y roster.
          </Text>
        </View>
      ) : (
        <FlatList
          data={saveFiles}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={DEFAULT_BRAND_COLOR}
            />
          }
          renderItem={({ item }) => {
            const brandColor =
              item.brands?.primary_color || DEFAULT_BRAND_COLOR;
            const brandBg = item.brands?.background_url;
            const brandLogo = item.brands?.logo_url;
            const gmAvatar = item.general_managers?.image_url;

            return (
              <TouchableOpacity
                style={[styles.bannerCard, { borderColor: `${brandColor}90` }]}
                onPress={() => handleOpenPreview(item)}
                activeOpacity={0.88}
              >
                {/* Fondo con la imagen del show */}
                <ImageBackground
                  source={brandBg ? { uri: brandBg } : undefined}
                  style={[
                    styles.bannerBg,
                    !brandBg && { backgroundColor: "#121216" },
                  ]}
                  imageStyle={styles.bannerImage}
                  resizeMode="cover"
                >
                  <View style={styles.bannerOverlay}>
                    <SparksOverlay color={brandColor} />

                    <View style={styles.bannerMainInfo}>
                      <View style={styles.topMetaRow}>
                        {brandLogo ? (
                          <Image
                            source={{ uri: brandLogo }}
                            style={styles.brandLogoIconLarge}
                            resizeMode="contain"
                          />
                        ) : null}

                        <View style={styles.brandBadgeWrapper}>
                          <Text
                            style={[styles.brandTagText, { color: brandColor }]}
                          >
                            {(item.brands?.name || "UNIVERSO").toUpperCase()}
                          </Text>
                          <Text style={styles.seasonText}>
                            TEMP. {item.season} • SEM. {item.current_week}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.saveName} numberOfLines={1}>
                        {item.name.toUpperCase()}
                      </Text>

                      <View style={styles.bottomMetaRow}>
                        <View style={styles.gmInfo}>
                          <Text style={styles.gmLabel}>GM ASIGNADO</Text>
                          <Text style={styles.gmName} numberOfLines={1}>
                            {(
                              item.general_managers?.name || "SIN ASIGNAR"
                            ).toUpperCase()}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.continueBtn,
                            { backgroundColor: brandColor },
                          ]}
                        >
                          <Text style={styles.continueText}>VER DETALLES</Text>
                          <ArrowRight size={14} color="#FFF" />
                        </View>
                      </View>
                    </View>

                    <View style={styles.bannerRight}>
                      <TouchableOpacity
                        style={styles.deleteBtnLarge}
                        onPress={() => handleDeleteSave(item.id, item.name)}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={18} color="#FFF" />
                      </TouchableOpacity>

                      <View style={styles.gmRenderWrapperLarge}>
                        {gmAvatar ? (
                          <Image
                            source={{ uri: gmAvatar }}
                            style={styles.gmRenderImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.gmRenderPlaceholder}>
                            <User size={36} color={baseColors.textMuted} />
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Botón Principal CTA: Crear Nuevo Universo */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/new-game" as any)}
        activeOpacity={0.82}
      >
        <View style={styles.buttonContent}>
          <Text style={styles.buttonText}>CREAR NUEVO UNIVERSO</Text>
          <Plus size={20} color="#FFF" style={styles.buttonIcon} />
        </View>
      </TouchableOpacity>

      {/* ======================================================== */}
      {/* 🚀 MODAL BOTTOM SHEET: PREVIEW CON FOCO EN LUCHADORES    */}
      {/* ======================================================== */}
      <CustomBottomSheet
        visible={previewVisible}
        onClose={() => setPreviewVisible(false)}
      >
        {selectedSave && (
          <View style={styles.modalContent}>
            {/* Header del Modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderBrand}>
                {selectedSave.brands?.logo_url ? (
                  <Image
                    source={{ uri: selectedSave.brands.logo_url }}
                    style={styles.modalBrandLogo}
                    resizeMode="contain"
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalSaveTitle} numberOfLines={1}>
                    {selectedSave.name.toUpperCase()}
                  </Text>
                  <Text style={styles.modalMetaText}>
                    GM:{" "}
                    {(
                      selectedSave.general_managers?.name || "N/A"
                    ).toUpperCase()}{" "}
                    • TEMP {selectedSave.season} SEM {selectedSave.current_week}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPreviewVisible(false)}
              >
                <X size={18} color="#FFF" />
              </TouchableOpacity>
            </View>

            {loadingPreview ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="small" color={brandAccentColor} />
                <Text style={styles.modalLoadingText}>
                  CARGANDO DATOS DE UNIVERSO...
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.modalBodyScroll}
              >
                {/* QUICK STATS (Línea limpia sin cajas) */}
                <View style={styles.quickStatsRow}>
                  <View style={styles.quickStatItem}>
                    <Users size={15} color={brandAccentColor} />
                    <Text style={styles.quickStatText}>
                      {previewData?.rosterCount || 0} LUCHADORES
                    </Text>
                  </View>

                  {selectedSave.enable_finances && (
                    <View style={styles.quickStatItem}>
                      <DollarSign size={15} color="#10B981" />
                      <Text
                        style={[styles.quickStatText, { color: "#10B981" }]}
                      >
                        ${selectedSave.current_budget.toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>

                {/* SHOWCASE DE LUCHADORES CAMPEONES (PROTAGONISTAS) */}
                <Text style={styles.modalSectionTitle}>
                  CAMPEONES MUNDIALES
                </Text>

                <View style={styles.championsHeroContainer}>
                  {/* Campeón Masculino */}
                  <View style={styles.championColumn}>
                    <View style={styles.wrestlerHeroFrame}>
                      {maleWorldTitle?.save_roster?.wrestlers?.image_url ? (
                        <Image
                          source={{
                            uri: maleWorldTitle.save_roster.wrestlers.image_url,
                          }}
                          style={styles.wrestlerHeroImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.wrestlerPlaceholder}>
                          <User size={40} color={baseColors.textMuted} />
                        </View>
                      )}

                      {/* Miniatura del Cinturón como Badge */}
                      {maleWorldTitle?.championships?.image_url ? (
                        <Image
                          source={{
                            uri: maleWorldTitle.championships.image_url,
                          }}
                          style={styles.beltBadgeOverlay}
                          resizeMode="contain"
                        />
                      ) : null}
                    </View>

                    <Text style={styles.champRoleText}>DIVISIÓN MASCULINA</Text>
                    <Text
                      style={styles.champWrestlerHeroName}
                      numberOfLines={1}
                    >
                      {maleWorldTitle?.save_roster?.wrestlers?.name?.toUpperCase() ||
                        "VACANTE"}
                    </Text>
                    <Text style={styles.champTitleSubText} numberOfLines={1}>
                      {maleWorldTitle?.name?.toUpperCase() ||
                        "CAMPEONATO MUNDIAL"}
                    </Text>
                  </View>

                  {/* Separador HUD */}
                  <View style={styles.heroCenterDivider}>
                    <Text style={styles.versusText}>VS</Text>
                  </View>

                  {/* Campeona Femenina */}
                  <View style={styles.championColumn}>
                    <View style={styles.wrestlerHeroFrame}>
                      {femaleWorldTitle?.save_roster?.wrestlers?.image_url ? (
                        <Image
                          source={{
                            uri: femaleWorldTitle.save_roster.wrestlers
                              .image_url,
                          }}
                          style={styles.wrestlerHeroImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.wrestlerPlaceholder}>
                          <User size={40} color={baseColors.textMuted} />
                        </View>
                      )}

                      {/* Miniatura del Cinturón como Badge */}
                      {femaleWorldTitle?.championships?.image_url ? (
                        <Image
                          source={{
                            uri: femaleWorldTitle.championships.image_url,
                          }}
                          style={styles.beltBadgeOverlay}
                          resizeMode="contain"
                        />
                      ) : null}
                    </View>

                    <Text style={styles.champRoleText}>DIVISIÓN FEMENINA</Text>
                    <Text
                      style={styles.champWrestlerHeroName}
                      numberOfLines={1}
                    >
                      {femaleWorldTitle?.save_roster?.wrestlers?.name?.toUpperCase() ||
                        "VACANTE"}
                    </Text>
                    <Text style={styles.champTitleSubText} numberOfLines={1}>
                      {femaleWorldTitle?.name?.toUpperCase() ||
                        "CAMPEONATO FEMENINO"}
                    </Text>
                  </View>
                </View>

                {/* OTROS TÍTULOS Y CAMPEONES EN LÍNEA */}
                {previewData?.titles && previewData.titles.length > 2 && (
                  <View style={styles.otherTitlesContainer}>
                    <Text style={styles.modalSectionTitle}>
                      OTROS TÍTULOS ACTIVOS ({previewData.titles.length})
                    </Text>
                    <View style={styles.otherTitlesList}>
                      {previewData.titles.map((t) => {
                        const wrestlerImg = t.save_roster?.wrestlers?.image_url;
                        const holderName =
                          t.save_roster?.wrestlers?.name?.toUpperCase() ||
                          "VACANTE";

                        return (
                          <View key={t.id} style={styles.titleCleanRow}>
                            {/* Avatar del Luchador Campeón */}
                            <View style={styles.miniWrestlerAvatar}>
                              {wrestlerImg ? (
                                <Image
                                  source={{ uri: wrestlerImg }}
                                  style={styles.miniWrestlerImg}
                                  resizeMode="cover"
                                />
                              ) : (
                                <User size={12} color={baseColors.textMuted} />
                              )}
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text
                                style={styles.titleCleanName}
                                numberOfLines={1}
                              >
                                {t.name.toUpperCase()}
                              </Text>
                            </View>

                            <Text
                              style={styles.titleCleanHolder}
                              numberOfLines={1}
                            >
                              {holderName}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </ScrollView>
            )}

            {/* BOTÓN CTA PRINCIPAL */}
            <TouchableOpacity
              style={[
                styles.enterSaveBtn,
                { backgroundColor: brandAccentColor },
                {
                  shadowColor: brandAccentColor,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.6,
                  shadowRadius: 10,
                  elevation: 8,
                },
              ]}
              onPress={() => handleConfirmEnterSave(selectedSave.id)}
              activeOpacity={0.82}
            >
              <Text style={styles.enterSaveBtnText}>ENTRAR AL RING</Text>
              <Play size={16} color="#FFF" fill="#FFF" />
            </TouchableOpacity>
          </View>
        )}
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionHeader: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 2.5,
  },
  listContent: {
    paddingBottom: spacing.md,
  },

  /* BANNER HERO TARJETA GUARDADO */
  bannerCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    marginBottom: spacing.lg,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.15)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 10,
    position: "relative",
  },
  bannerBg: {
    width: "100%",
    height: 185,
  },
  bannerImage: {
    opacity: 0.45,
  },
  bannerOverlay: {
    flex: 1,
    backgroundColor: "rgba(8, 8, 12, 0.60)",
    flexDirection: "row",
    alignItems: "stretch",
    position: "relative",
  },

  /* SPARKS */
  sparksContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  spark: {
    position: "absolute",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 6,
  },

  /* CONTENIDO LADO IZQUIERDO */
  bannerMainInfo: {
    flex: 1,
    paddingVertical: spacing.md + 2,
    paddingLeft: spacing.lg,
    justifyContent: "space-between",
    zIndex: 2,
  },
  topMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandLogoIconLarge: {
    width: 48,
    height: 48,
  },
  brandBadgeWrapper: {
    justifyContent: "center",
  },
  brandTagText: {
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  seasonText: {
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    marginTop: 1,
  },
  saveName: {
    fontSize: typography.sizes.lg + 1,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 1,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginVertical: 4,
  },
  bottomMetaRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingRight: spacing.xs,
  },
  gmInfo: {
    justifyContent: "center",
    flex: 1,
    marginRight: 8,
  },
  gmLabel: {
    fontSize: 8,
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  gmName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  continueText: {
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 1.2,
  },

  /* LADO DERECHO (GM Y BORRAR) */
  bannerRight: {
    width: 120,
    height: "100%",
    justifyContent: "space-between",
    alignItems: "flex-end",
    zIndex: 2,
  },
  deleteBtnLarge: {
    marginTop: spacing.sm,
    marginRight: spacing.md,
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  gmRenderWrapperLarge: {
    width: 110,
    height: 135,
    borderTopLeftRadius: 14,
    overflow: "hidden",
    alignSelf: "flex-end",
  },
  gmRenderImage: {
    width: "100%",
    height: "100%",
  },
  gmRenderPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* ESTADO VACÍO */
  emptyCard: {
    backgroundColor: "rgba(16, 16, 22, 0.75)",
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: "center",
    marginVertical: spacing.md,
    borderWidth: 1,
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

  /* BOTÓN CTA CREAR UNIVERSO */
  button: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.md - 1,
    letterSpacing: 1.5,
  },
  buttonIcon: {
    marginLeft: spacing.sm,
  },

  /* ======================================================== */
  /* ESTILOS MODAL PREVIEW PROTAGONIZADO POR LUCHADORES      */
  /* ======================================================== */
  modalContent: {
    paddingBottom: spacing.xs,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: "rgba(255, 255, 255, 0.12)",
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  modalHeaderBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
  },
  modalBrandLogo: {
    width: 40,
    height: 48,
  },
  modalSaveTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 1.5,
  },
  modalMetaText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalLoading: {
    paddingVertical: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  modalLoadingText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  modalBodyScroll: {
    maxHeight: 410,
  },
  quickStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  quickStatItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  quickStatText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  modalSectionTitle: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: "#FFD700",
    letterSpacing: 1.8,
    marginBottom: spacing.sm,
  },

  /* SHOWCASE HERO DE CAMPEONES (PROTAGONISMO A LOS RENDERS) */
  championsHeroContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  championColumn: {
    flex: 1,
    alignItems: "center",
  },
  wrestlerHeroFrame: {
    width: 100,
    height: 100,
    borderRadius: 100,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 2,
    borderColor: "#FFD700",
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  wrestlerHeroImg: {
    width: "100%",
    height: "100%",
  },
  wrestlerPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  beltBadgeOverlay: {
    position: "absolute",
    bottom: -2,
    width: 80,
    height: 40,
  },
  champRoleText: {
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    color: "#FFD700",
    letterSpacing: 1,
    marginBottom: 2,
  },
  champWrestlerHeroName: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 0.8,
    textAlign: "center",
  },
  champTitleSubText: {
    fontSize: 8,
    fontWeight: typography.weights.bold,
    color: baseColors.textMuted,
    letterSpacing: 0.5,
    textAlign: "center",
    marginTop: 1,
  },
  heroCenterDivider: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  versusText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: "rgba(255, 255, 255, 0.25)",
    letterSpacing: 1.5,
  },

  /* OTROS TÍTULOS EN LISTA LIMPIA */
  otherTitlesContainer: {
    marginBottom: spacing.md,
  },
  otherTitlesList: {
    gap: 8,
  },
  titleCleanRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.15)",
    gap: 10,
  },
  miniWrestlerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 100,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "#FFD700",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  miniWrestlerImg: {
    width: "100%",
    height: "100%",
  },
  titleCleanName: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: "#FFD700",
    letterSpacing: 0.8,
  },
  titleCleanHolder: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },

  enterSaveBtn: {
    height: 52,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  enterSaveBtnText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.sm,
    letterSpacing: 2,
  },
});
