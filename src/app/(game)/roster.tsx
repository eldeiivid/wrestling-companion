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
  rosterService,
  RosterWrestlerItem,
} from "../../services/rosterService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";

type SortOption = "name" | "wins" | "losses" | "ring_level" | "mic";

export default function RosterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [roster, setRoster] = useState<RosterWrestlerItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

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
      const data = await rosterService.getFullRoster(saveId);
      setRoster(data);
    } catch (error: any) {
      console.error("Error al cargar datos del roster:", error);
      Alert.alert("Error", "No se pudo cargar el Roster de la partida.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useFocusEffect(
    useCallback(() => {
      loadRoster();
    }, [loadRoster]),
  );

  // Lista de clases únicas
  const availableClasses = useMemo(() => {
    const classes = new Set<string>();
    roster.forEach((item) => {
      const mainCls = item.main_class || item.wrestlers?.main_class;
      if (mainCls) classes.add(mainCls.toUpperCase());
    });
    return ["all", ...Array.from(classes)];
  }, [roster]);

  // Filtrado y Ordenamiento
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
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando Roster...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Barra Superior con Contador y Accesos Directos */}
      <View style={styles.topBar}>
        <Text style={styles.subtitle}>
          Roster: <Text style={styles.countText}>{filteredRoster.length}</Text>{" "}
          / {roster.length}
        </Text>

        <View style={styles.topActionsRight}>
          {/* 🔥 Acceso a Feudos */}
          <TouchableOpacity
            style={[styles.iconBtn, styles.btnRivalryNav]}
            onPress={() =>
              router.push({
                pathname: "/(game)/rivalries" as any,
                params: { saveId },
              })
            }
          >
            <Text style={styles.iconBtnText}>🔥 Feudos</Text>
          </TouchableOpacity>

          {/* 🛒 Acceso a Mercado */}
          <TouchableOpacity
            style={[styles.iconBtn, styles.btnMarketNav]}
            onPress={() =>
              router.push({
                pathname: "/(game)/market" as any,
                params: { saveId },
              })
            }
          >
            <Text style={styles.iconBtnText}>🛒 Mercado</Text>
          </TouchableOpacity>

          {/* Alternar Vista Grid / Lista */}
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setViewMode(viewMode === "list" ? "grid" : "list")}
          >
            <Text style={styles.iconBtnText}>
              {viewMode === "list" ? "🔲 Grid" : "📜 Lista"}
            </Text>
          </TouchableOpacity>

          {/* Modal Filtros */}
          <TouchableOpacity
            style={[styles.iconBtn, styles.btnFilterModal]}
            onPress={() => setShowFilterModal(true)}
          >
            <Text style={styles.iconBtnText}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Buscador */}
      <TextInput
        style={styles.searchInput}
        placeholder="🔍 Buscar luchador por nombre..."
        placeholderTextColor="#888"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Chips Rápidos de Bando */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[
            styles.filterChip,
            filterCrowd === "all" && styles.filterChipActive,
          ]}
          onPress={() => setFilterCrowd("all")}
        >
          <Text style={styles.filterChipText}>Todos</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            filterCrowd === "face" && styles.filterChipActive,
          ]}
          onPress={() => setFilterCrowd("face")}
        >
          <Text style={styles.filterChipText}>😇 Faces</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            filterCrowd === "heel" && styles.filterChipActive,
          ]}
          onPress={() => setFilterCrowd("heel")}
        >
          <Text style={styles.filterChipText}>😈 Heels</Text>
        </TouchableOpacity>
      </View>

      {/* Lista / Grid de Luchadores */}
      {filteredRoster.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No se encontraron luchadores con los filtros seleccionados.
          </Text>
        </View>
      ) : (
        <FlatList
          key={viewMode}
          data={filteredRoster}
          numColumns={viewMode === "grid" ? 2 : 1}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          columnWrapperStyle={viewMode === "grid" ? styles.gridRow : undefined}
          renderItem={({ item }) => {
            const wrestler = item.wrestlers;
            const isFace = item.crowd?.toLowerCase() === "face";

            if (viewMode === "grid") {
              return (
                <TouchableOpacity
                  style={styles.gridCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: `/(game)/roster/${item.id}` as any,
                      params: { saveId },
                    })
                  }
                >
                  {item.activeTitle && (
                    <View style={styles.titleBadgeGrid}>
                      <Text style={styles.titleBadgeTextGrid}>
                        🏆 {item.activeTitle.name}
                      </Text>
                    </View>
                  )}

                  {wrestler?.image_url ? (
                    <Image
                      source={{ uri: wrestler.image_url }}
                      style={styles.gridAvatar}
                    />
                  ) : (
                    <View style={styles.gridAvatarPlaceholder}>
                      <Text style={styles.avatarText}>🤼</Text>
                    </View>
                  )}

                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {wrestler?.name || "Desconocido"}
                  </Text>

                  <View style={styles.gridBadgesRow}>
                    <Text
                      style={[
                        styles.crowdBadge,
                        isFace ? styles.faceBadge : styles.heelBadge,
                      ]}
                    >
                      {item.crowd?.toUpperCase()}
                    </Text>
                    <Text style={styles.statBadge}>🥋 {item.ring_level}</Text>
                    <Text style={styles.statBadge}>🎙️ {item.mic}</Text>
                  </View>

                  {item.activeRivalry && (
                    <Text style={styles.rivalryGridText} numberOfLines={1}>
                      🔥 vs {item.activeRivalry.opponentName}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            }

            // Vista Lista
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/roster/${item.id}` as any,
                    params: { saveId },
                  })
                }
              >
                {wrestler?.image_url ? (
                  <Image
                    source={{ uri: wrestler.image_url }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>🤼</Text>
                  </View>
                )}

                <View style={styles.cardInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.wrestlerName} numberOfLines={1}>
                      {wrestler?.name || "Desconocido"}
                    </Text>

                    <Text
                      style={[
                        styles.crowdBadge,
                        isFace ? styles.faceBadge : styles.heelBadge,
                      ]}
                    >
                      {item.crowd?.toUpperCase()}
                    </Text>
                  </View>

                  <Text style={styles.wrestlerClass}>
                    {(
                      item.main_class ||
                      wrestler?.main_class ||
                      "Striker"
                    ).toUpperCase()}
                    {item.secondary_class
                      ? ` / ${item.secondary_class.toUpperCase()}`
                      : ""}
                  </Text>

                  {item.activeTitle && (
                    <View style={styles.titleBadgeRow}>
                      <Text style={styles.titleBadgeText}>
                        🏆 Campeón: {item.activeTitle.name}
                      </Text>
                    </View>
                  )}

                  {item.activeRivalry && (
                    <View style={styles.rivalryBadgeRow}>
                      <Text style={styles.rivalryBadgeText}>
                        🔥 Rivalidad (Nv. {item.activeRivalry.level}): vs{" "}
                        {item.activeRivalry.opponentName}
                      </Text>
                    </View>
                  )}

                  <View style={styles.statsRow}>
                    <Text style={styles.statBadge}>
                      🥋 Ring: {item.ring_level}
                    </Text>
                    <Text style={styles.statBadge}>🎙️ Mic: {item.mic}</Text>
                    <Text style={styles.recordBadge}>
                      W: {item.wins || 0} / L: {item.losses || 0}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* ⚙️ INTEGRACIÓN DE TU CUSTOM BOTTOM SHEET */}
      <CustomBottomSheet
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
      >
        <Text style={styles.modalTitle}>⚙️ Filtros y Ordenamiento</Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* ORDENAR POR */}
          <Text style={styles.filterSectionTitle}>Ordenar Roster Por:</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "name", label: "Nombre (A-Z)" },
              { id: "ring_level", label: "Ring Level" },
              { id: "mic", label: "Micrófono" },
              { id: "wins", label: "Más Victorias" },
              { id: "losses", label: "Más Derrotas" },
            ].map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.modalChip,
                  sortBy === s.id && styles.modalChipActive,
                ]}
                onPress={() => setSortBy(s.id as SortOption)}
              >
                <Text style={styles.modalChipText}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* GÉNERO */}
          <Text style={styles.filterSectionTitle}>Género:</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "all", label: "Todos" },
              { id: "male", label: "Hombres" },
              { id: "female", label: "Mujeres" },
            ].map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[
                  styles.modalChip,
                  filterGender === g.id && styles.modalChipActive,
                ]}
                onPress={() => setFilterGender(g.id as any)}
              >
                <Text style={styles.modalChipText}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* RIVALIDADES */}
          <Text style={styles.filterSectionTitle}>Estado de Rivalidades:</Text>
          <View style={styles.modalChipsRow}>
            {[
              { id: "all", label: "Todos" },
              { id: "in_rivalry", label: "🔥 En Rivalidad" },
              { id: "free", label: "🟢 Disponibles" },
            ].map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.modalChip,
                  filterRivalry === r.id && styles.modalChipActive,
                ]}
                onPress={() => setFilterRivalry(r.id as any)}
              >
                <Text style={styles.modalChipText}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* CLASES */}
          <Text style={styles.filterSectionTitle}>Clase de Luchador:</Text>
          <View style={styles.modalChipsRow}>
            {availableClasses.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.modalChip,
                  selectedClass === c && styles.modalChipActive,
                ]}
                onPress={() => setSelectedClass(c)}
              >
                <Text style={styles.modalChipText}>
                  {c === "all" ? "Todas" : c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.btnCloseModal}
          onPress={() => setShowFilterModal(false)}
        >
          <Text style={styles.btnCloseText}>Aplicar Filtros</Text>
        </TouchableOpacity>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 14 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: { color: "#FFF", marginTop: 10 },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  subtitle: { fontSize: 13, color: "#AAA" },
  countText: { color: "#E50914", fontWeight: "bold" },
  topActionsRight: { flexDirection: "row", gap: 6, alignItems: "center" },
  iconBtn: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnRivalryNav: { backgroundColor: "#B71C1C" },
  btnMarketNav: { backgroundColor: "#1B5E20" },
  btnFilterModal: { backgroundColor: "#2A2A2A" },
  iconBtnText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },

  searchInput: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    padding: 10,
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 10,
  },
  filterRow: { flexDirection: "row", marginBottom: 12 },
  filterChip: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: "#E50914" },
  filterChipText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { color: "#888", fontSize: 13, textAlign: "center" },

  /* Estilos Lista */
  card: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: { width: 56, height: 56, borderRadius: 28, marginRight: 12 },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 22 },
  cardInfo: { flex: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wrestlerName: { color: "#FFF", fontSize: 15, fontWeight: "bold", flex: 1 },
  wrestlerClass: { color: "#AAA", fontSize: 11, marginVertical: 2 },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  statBadge: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  recordBadge: {
    backgroundColor: "#121212",
    color: "#4CAF50",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  crowdBadge: {
    fontSize: 9,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    color: "#FFF",
  },
  faceBadge: { backgroundColor: "#2E7D32" },
  heelBadge: { backgroundColor: "#C62828" },

  titleBadgeRow: {
    backgroundColor: "rgba(255,215,0,0.15)",
    padding: 4,
    borderRadius: 4,
    marginTop: 4,
  },
  titleBadgeText: { color: "#FFD700", fontSize: 11, fontWeight: "bold" },
  rivalryBadgeRow: {
    backgroundColor: "rgba(229,9,20,0.15)",
    padding: 4,
    borderRadius: 4,
    marginTop: 4,
  },
  rivalryBadgeText: { color: "#FF5252", fontSize: 10, fontWeight: "bold" },

  /* Estilos Grid */
  gridRow: { justifyContent: "space-between" },
  gridCard: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center",
  },
  gridAvatar: { width: 64, height: 64, borderRadius: 32, marginBottom: 6 },
  gridAvatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  titleBadgeGrid: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  titleBadgeTextGrid: { color: "#000", fontSize: 9, fontWeight: "bold" },
  gridBadgesRow: {
    flexDirection: "row",
    gap: 4,
    marginTop: 4,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  rivalryGridText: {
    color: "#FF5252",
    fontSize: 10,
    marginTop: 4,
    fontWeight: "bold",
  },

  /* Modal Content Inside CustomBottomSheet */
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 14,
  },
  filterSectionTitle: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 6,
  },
  modalChipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  modalChip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  modalChipActive: { backgroundColor: "#E50914" },
  modalChipText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  btnCloseModal: {
    backgroundColor: "#E50914",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 16,
  },
  btnCloseText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
});
