import React, { useEffect, useState, useCallback } from "react";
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
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { gameService, SaveRosterItem } from "../../services/gameService";
import { rivalryService, Rivalry } from "../../services/rivalryService";

// Estructura para mapear rápidamente qué luchador está en qué rivalidad
interface ActiveRivalryInfo {
  rivalryId: string;
  level: number;
}

export default function RosterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [roster, setRoster] = useState<SaveRosterItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCrowd, setFilterCrowd] = useState<"all" | "face" | "heel">(
    "all",
  );

  // Mapa de luchadores en rivalidad activa: key = roster_id, value = { rivalryId, level }
  const [activeRivalriesMap, setActiveRivalriesMap] = useState<
    Record<string, ActiveRivalryInfo>
  >({});

  const loadData = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);

      // Cargar Roster y Rivalidades en paralelo
      const [rosterData, rivalriesData] = await Promise.all([
        gameService.getSaveRoster(saveId),
        rivalryService.getRivalries(saveId),
      ]);

      setRoster(rosterData);

      // Filtrar solo las rivalidades activas y asociar cada roster_id a su rivalidad
      const rivMap: Record<string, ActiveRivalryInfo> = {};

      rivalriesData
        .filter((r) => r.is_active)
        .forEach((rivalry) => {
          rivalry.participants?.forEach((participant) => {
            if (participant.roster_id) {
              rivMap[participant.roster_id] = {
                rivalryId: rivalry.id,
                level: rivalry.level,
              };
            }
          });
        });

      setActiveRivalriesMap(rivMap);
    } catch (error: any) {
      console.error("Error al cargar datos del roster:", error);
      Alert.alert("Error", "No se pudo cargar el Roster de la partida.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  // Recarga el roster y rivalidades cada vez que la pantalla toma foco
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // Filtrado de luchadores
  const filteredRoster = roster.filter((item) => {
    const wrestlerName = item.wrestlers?.name || "";
    const matchesSearch = wrestlerName
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCrowd = filterCrowd === "all" || item.crowd === filterCrowd;
    return matchesSearch && matchesCrowd;
  });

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
      {/* Header Título y Conteo */}
      <View style={styles.headerTop}>
        <Text style={styles.title}>Roster de la Marca</Text>
        <Text style={styles.subtitle}>
          Contratados: <Text style={styles.countText}>{roster.length}</Text>
        </Text>
      </View>

      {/* Botones de Navegación Rápida (Mercado & Rivalidades) */}
      <View style={styles.actionNavRow}>
        <TouchableOpacity
          style={[styles.navBtn, styles.btnRivalries]}
          onPress={() =>
            router.push({
              pathname: "/(game)/rivalries" as any,
              params: { saveId },
            })
          }
        >
          <Text style={styles.navBtnText}>🔥 Rivalidades</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navBtn, styles.btnMarket]}
          onPress={() =>
            router.push({
              pathname: "/(game)/market" as any,
              params: { saveId },
            })
          }
        >
          <Text style={styles.navBtnText}>🛒 Mercado</Text>
        </TouchableOpacity>
      </View>

      {/* Buscador */}
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar luchador..."
        placeholderTextColor="#888"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Filtro por Bando */}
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
          <Text style={styles.filterChipText}>Faces (Técnicos)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterChip,
            filterCrowd === "heel" && styles.filterChipActive,
          ]}
          onPress={() => setFilterCrowd("heel")}
        >
          <Text style={styles.filterChipText}>Heels (Rudos)</Text>
        </TouchableOpacity>
      </View>

      {/* Lista del Roster */}
      {filteredRoster.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No se encontraron luchadores en este filtro.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredRoster}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item }) => {
            const wrestler = item.wrestlers;
            const isFace = item.crowd === "face";
            const rivalryInfo = activeRivalriesMap[item.id]; // 👈 Revisa si este luchador está en rivalidad activa

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/wrestler/${item.id}` as any,
                    params: { saveId },
                  })
                }
              >
                {/* Avatar / Imagen */}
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

                {/* Detalles principales */}
                <View style={styles.cardInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.wrestlerName}>
                      {wrestler?.name || "Desconocido"}
                    </Text>
                  </View>

                  <Text style={styles.wrestlerClass}>
                    {wrestler?.main_class?.toUpperCase() || "STRIKER"}
                    {item.secondary_class
                      ? ` / ${item.secondary_class.toUpperCase()}`
                      : ""}
                  </Text>

                  <View style={styles.statsRow}>
                    <Text style={styles.statBadge}>
                      In-Ring: {item.ring_level}
                    </Text>
                    <Text style={styles.statBadge}>Mic: {item.mic}/5</Text>
                    <Text
                      style={[
                        styles.crowdBadge,
                        isFace ? styles.faceBadge : styles.heelBadge,
                      ]}
                    >
                      {item.crowd.toUpperCase()}
                    </Text>

                    {/* 🔥 BANNER DE RIVALIDAD ACTIVA */}
                    {rivalryInfo && (
                      <TouchableOpacity
                        style={styles.rivalryBadge}
                        onPress={() =>
                          router.push({
                            pathname:
                              `/(game)/rivalry/${rivalryInfo.rivalryId}` as any,
                          })
                        }
                      >
                        <Text style={styles.rivalryBadgeText}>
                          🔥 Nv. {rivalryInfo.level}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.contractText}>
                    Contrato:{" "}
                    <Text style={styles.contractHighlight}>
                      {item.contract_weeks_left} sem.
                    </Text>{" "}
                    restantes
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: { color: "#FFF", marginTop: 10 },
  headerTop: {
    marginBottom: 10,
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#FFF" },
  subtitle: { fontSize: 13, color: "#AAA", marginTop: 2 },
  countText: { color: "#E50914", fontWeight: "bold" },

  /* Barra de Navegación Rápida */
  actionNavRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  navBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  btnRivalries: {
    backgroundColor: "#D32F2F",
  },
  btnMarket: {
    backgroundColor: "#2E7D32",
  },
  navBtnText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  searchInput: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    padding: 12,
    borderRadius: 8,
    fontSize: 15,
    marginBottom: 10,
  },
  filterRow: { flexDirection: "row", marginBottom: 14 },
  filterChip: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: "#E50914" },
  filterChipText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { color: "#888", fontSize: 14 },
  card: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: { width: 60, height: 60, borderRadius: 30, marginRight: 12 },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 24 },
  cardInfo: { flex: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wrestlerName: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  wrestlerClass: { color: "#AAA", fontSize: 11, marginVertical: 2 },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    flexWrap: "wrap",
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
  crowdBadge: {
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    color: "#FFF",
  },
  faceBadge: { backgroundColor: "#007AFF" },
  heelBadge: { backgroundColor: "#DC3545" },

  /* Badge de Rivalidad */
  rivalryBadge: {
    backgroundColor: "#E50914",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rivalryBadgeText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "bold",
  },

  contractText: { color: "#888", fontSize: 11, marginTop: 4 },
  contractHighlight: { color: "#FFF", fontWeight: "bold" },
});
