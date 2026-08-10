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
  hallOfFameService,
  HallOfFameItem,
} from "../../services/hallOfFameService";
import { supabase } from "../../lib/supabase";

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
  icon: string;
}

const CATEGORIES: CategoryTab[] = [
  { key: "reigns", label: "Reinados Más Largos", icon: "🏆" },
  { key: "defenses", label: "Más Defensas", icon: "🛡️" },
  { key: "wm_main", label: "WrestleMania Main Events", icon: "⭐" },
  { key: "chamber", label: "Elimination Chamber", icon: "⛓️" },
  { key: "mitb", label: "Money in the Bank", icon: "💼" },
  { key: "wins", label: "Más Victorias", icon: "🥊" },
  { key: "matches", label: "Luchas 4⭐ o +", icon: "🌟" },
];

export default function HallOfFameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [activeCategory, setActiveCategory] = useState<CategoryType>("reigns");
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<HallOfFameItem[]>([]);
  const [currentWeek, setCurrentWeek] = useState<number>(1);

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
    return { badge: `#${index + 1}`, color: "#777" };
  };

  return (
    <View style={styles.container}>
      {/* Header Superior */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnBack}>
          <Text style={styles.btnBackText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏛️ Salón de la Fama & Récords</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Selector de Categorías (Pestañas horizontales) */}
      <View style={styles.tabsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[styles.tabChip, isSelected && styles.tabChipSelected]}
                onPress={() => setActiveCategory(cat.key)}
              >
                <Text style={styles.tabIcon}>{cat.icon}</Text>
                <Text
                  style={[styles.tabText, isSelected && styles.tabTextSelected]}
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
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.loadingText}>
            Consultando los anales de la historia...
          </Text>
        </View>
      ) : records.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>📜</Text>
          <Text style={styles.emptyTitle}>Sin registros aún</Text>
          <Text style={styles.emptySub}>
            Sigue avanzando en la simulación para que tus luchadores rompan
            récords históricos.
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
                  isTop3 && { borderColor: color, borderWidth: 1 },
                ]}
              >
                {/* Ranking Position */}
                <View style={styles.rankContainer}>
                  <Text style={[styles.rankText, { color }]}>{badge}</Text>
                </View>

                {/* Avatar / Imagen */}
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={{ fontSize: 20 }}>🤼‍♂️</Text>
                  </View>
                )}

                {/* Info Principal */}
                <View style={styles.infoBox}>
                  <Text style={styles.wrestlerName} numberOfLines={2}>
                    {item.wrestlerName}
                    {item.secondaryName ? ` & ${item.secondaryName}` : ""}
                  </Text>

                  {item.titleName && (
                    <Text style={styles.titleName}>🏆 {item.titleName}</Text>
                  )}

                  {item.highlightText && (
                    <Text style={styles.highlightText}>
                      {item.highlightText}
                    </Text>
                  )}
                </View>

                {/* Valor de la Estadística */}
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{item.statValue}</Text>
                  <Text style={styles.statLabel}>{item.statLabel}</Text>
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
    marginTop: 40,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  btnBack: { padding: 4 },
  btnBackText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  headerTitle: { color: "#FFD700", fontSize: 17, fontWeight: "bold" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: { color: "#AAA", marginTop: 12, fontSize: 13 },
  emptyIcon: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  emptySub: {
    color: "#777",
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 20,
  },

  /* TABS HORIZONTALES */
  tabsContainer: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#222",
    paddingBottom: 10,
  },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#333",
  },
  tabChipSelected: {
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    borderColor: "#FFD700",
  },
  tabIcon: { fontSize: 13, marginRight: 6 },
  tabText: { color: "#888", fontSize: 12, fontWeight: "600" },
  tabTextSelected: { color: "#FFD700", fontWeight: "bold" },

  /* TARJETAS DE RÉCORD */
  recordsList: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  recordCard: {
    backgroundColor: "#1A1A1A",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  rankContainer: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#444",
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#2A2A2A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  infoBox: {
    flex: 1,
    marginRight: 8,
  },
  wrestlerName: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  titleName: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  highlightText: {
    color: "#AAA",
    fontSize: 11,
    marginTop: 2,
  },
  statBox: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  statValue: {
    color: "#4CAF50",
    fontSize: 14,
    fontWeight: "bold",
  },
  statLabel: {
    color: "#666",
    fontSize: 9,
    marginTop: 2,
    textAlign: "right",
  },
});
