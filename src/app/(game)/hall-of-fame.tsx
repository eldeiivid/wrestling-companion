import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Trophy,
  Shield,
  Star,
  Award,
  Briefcase,
  Users,
  Flame,
  Medal,
  Scroll,
} from "lucide-react-native";
import {
  hallOfFameService,
  HallOfFameItem,
} from "../../services/hallOfFameService";
import { supabase } from "../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

type CategoryType =
  | "reigns"
  | "defenses"
  | "wm_main"
  | "chamber"
  | "mitb"
  | "wins"
  | "matches";

interface CategoryTab {
  key: CategoryType;
  label: string;
  icon: React.ReactNode;
}

export default function HallOfFameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

  const [activeCategory, setActiveCategory] = useState<CategoryType>("reigns");
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<HallOfFameItem[]>([]);
  const [currentWeek, setCurrentWeek] = useState<number>(1);

  const CATEGORIES: CategoryTab[] = [
    {
      key: "reigns",
      label: "REINADOS MÁS LARGOS",
      icon: <Trophy size={14} color="#FFD700" />,
    },
    {
      key: "defenses",
      label: "MÁS DEFENSAS",
      icon: <Shield size={14} color="#10B981" />,
    },
    {
      key: "wm_main",
      label: "WRESTLEMANIA MAIN EVENTS",
      icon: <Star size={14} color="#FFD700" />,
    },
    {
      key: "chamber",
      label: "ELIMINATION CHAMBER",
      icon: <Award size={14} color="#007AFF" />,
    },
    {
      key: "mitb",
      label: "MONEY IN THE BANK",
      icon: <Briefcase size={14} color="#FFD700" />,
    },
    {
      key: "wins",
      label: "MÁS VICTORIAS",
      icon: <Users size={14} color="#10B981" />,
    },
    {
      key: "matches",
      label: "LUCHAS 4 ESTRELLAS O +",
      icon: <Flame size={14} color="#FF6B00" />,
    },
  ];

  // Cargar información de la semana actual
  useEffect(() => {
    async function loadSaveInfo() {
      if (!saveId) return;
      const { data } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", saveId)
        .maybeSingle();

      if (data?.current_week) {
        setCurrentWeek(data.current_week);
      }
    }
    loadSaveInfo();
  }, [saveId]);

  // Cargar datos según la categoría seleccionada
  const fetchCategoryData = useCallback(async () => {
    if (!saveId) return;
    setLoading(true);

    try {
      let data: HallOfFameItem[] = [];

      switch (activeCategory) {
        case "reigns":
          data = await hallOfFameService.getTopLongestReigns(
            saveId,
            currentWeek,
          );
          break;
        case "defenses":
          data = await hallOfFameService.getTopTitleDefenses(saveId);
          break;
        case "wm_main":
          data = await hallOfFameService.getTopWrestleManiaMainEvents(saveId);
          break;
        case "chamber":
          data =
            await hallOfFameService.getTopEliminationChamberWinners(saveId);
          break;
        case "mitb":
          data = await hallOfFameService.getTopMitbWinners(saveId);
          break;
        case "wins":
          data = await hallOfFameService.getTopWins(saveId);
          break;
        case "matches":
          data = await hallOfFameService.getTopStarMatches(saveId);
          break;
      }

      setRecords(data);
    } catch (error) {
      console.error("Error cargando récords:", error);
    } finally {
      setLoading(false);
    }
  }, [saveId, activeCategory, currentWeek]);

  useEffect(() => {
    fetchCategoryData();
  }, [fetchCategoryData]);

  // Renderizar la posición del ranking (Medallas para Top 3)
  const getRankBadge = (index: number) => {
    if (index === 0) return { badge: "🥇", color: "#FFD700" };
    if (index === 1) return { badge: "🥈", color: "#C0C0C0" };
    if (index === 2) return { badge: "🥉", color: "#CD7F32" };
    return { badge: `#${index + 1}`, color: baseColors.textMuted };
  };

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
        <Text style={styles.headerTitle}>SALÓN DE LA FAMA & RÉCORDS</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Selector de Categorías (Pestañas horizontales) */}
      <View style={styles.tabsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.md }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.tabChip,
                  isSelected && {
                    backgroundColor: `${brandColor}25`,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setActiveCategory(cat.key)}
                activeOpacity={0.8}
              >
                <View style={styles.tabIconWrapper}>{cat.icon}</View>
                <Text
                  style={[
                    styles.tabText,
                    isSelected && {
                      color: "#FFF",
                      fontWeight: typography.weights.heavy,
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Lista de Récords */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={brandColor} />
          <Text style={styles.loadingText}>
            CONSULTANDO LOS ANALES DE LA HISTORIA...
          </Text>
        </View>
      ) : records.length === 0 ? (
        <View style={styles.center}>
          <Scroll
            size={40}
            color={baseColors.textMuted}
            style={{ marginBottom: spacing.sm }}
          />
          <Text style={styles.emptyTitle}>SIN REGISTROS AÚN</Text>
          <Text style={styles.emptySub}>
            SIGUE AVANZANDO EN LA SIMULACIÓN PARA QUE TUS LUCHADORES ROMPAN
            RÉCORDS HISTÓRICOS.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.recordsList}
          showsVerticalScrollIndicator={false}
        >
          {records.map((item, index) => {
            const { badge, color } = getRankBadge(index);
            const isTop3 = index < 3;

            return (
              <View
                key={item.id || index}
                style={[
                  styles.recordCard,
                  isTop3 && { borderColor: `${color}80`, borderWidth: 1.5 },
                ]}
              >
                {/* Ranking Position */}
                <View style={styles.rankContainer}>
                  <Text style={[styles.rankText, { color }]}>{badge}</Text>
                </View>

                {/* Avatar / Imagen */}
                <View style={styles.avatarFrame}>
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Users size={20} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                {/* Info Principal */}
                <View style={styles.infoBox}>
                  <Text style={styles.wrestlerName} numberOfLines={2}>
                    {(item.wrestlerName || "LUCHADOR").toUpperCase()}
                    {item.secondaryName
                      ? ` & ${item.secondaryName.toUpperCase()}`
                      : ""}
                  </Text>

                  {item.titleName && (
                    <View style={styles.titleRow}>
                      <Trophy size={11} color="#FFD700" />
                      <Text style={styles.titleName} numberOfLines={1}>
                        {item.titleName.toUpperCase()}
                      </Text>
                    </View>
                  )}

                  {item.highlightText && (
                    <Text style={styles.highlightText} numberOfLines={1}>
                      {item.highlightText.toUpperCase()}
                    </Text>
                  )}
                </View>

                {/* Valor de la Estadística */}
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color: brandColor }]}>
                    {item.statValue}
                  </Text>
                  <Text style={styles.statLabel}>
                    {(item.statLabel || "").toUpperCase()}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  btnBack: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 4,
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  loadingText: {
    color: baseColors.textMuted,
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  emptySub: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 0.8,
    lineHeight: 16,
  },

  /* TABS HORIZONTALES */
  tabsContainer: {
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    paddingBottom: spacing.sm,
  },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: spacing.xs + 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 6,
  },
  tabIconWrapper: {
    justifyContent: "center",
    alignItems: "center",
  },
  tabText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  /* TARJETAS DE RÉCORD */
  recordsList: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl + 20,
  },
  recordCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    padding: spacing.sm + 2,
    marginBottom: spacing.xs + 4,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  rankContainer: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
  },
  avatarFrame: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginRight: spacing.sm + 2,
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  infoBox: {
    flex: 1,
    marginRight: spacing.xs,
  },
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  titleName: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  highlightText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  statBox: {
    alignItems: "flex-end",
    justifyContent: "center",
    minWidth: 50,
  },
  statValue: {
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
    textAlign: "right",
    letterSpacing: 0.5,
  },
});
