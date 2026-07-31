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
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { rivalryService, Rivalry } from "../../services/rivalryService";
import { gameService, SaveRosterItem } from "../../services/gameService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";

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

  // Cargar rivalidades y roster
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

  // Refresca automáticamente al volver de la pantalla de detalle
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // Manejo de Selección al Crear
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

  // Guardar Rivalidad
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

  const filteredRivalries = rivalries.filter(
    (r) => r.is_active === filterActive,
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando Rivalidades...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Rivalidades</Text>
          <Text style={styles.subtitle}>
            Total: <Text style={{ color: "#E50914" }}>{rivalries.length}</Text>{" "}
            registradas
          </Text>
        </View>

        <TouchableOpacity
          style={styles.btnCreate}
          onPress={() => {
            setSelectedSideA([]);
            setSelectedSideB([]);
            setShowCreateModal(true);
          }}
        >
          <Text style={styles.btnCreateText}>+ Crear Feudo</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, filterActive && styles.tabActive]}
          onPress={() => setFilterActive(true)}
        >
          <Text style={[styles.tabText, filterActive && styles.tabTextActive]}>
            🔥 Activas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, !filterActive && styles.tabActive]}
          onPress={() => setFilterActive(false)}
        >
          <Text style={[styles.tabText, !filterActive && styles.tabTextActive]}>
            🏁 Finalizadas
          </Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Rivalidades */}
      {filteredRivalries.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No hay rivalidades {filterActive ? "activas" : "finalizadas"}.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredRivalries}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item }) => {
            const sideA =
              item.participants?.filter((p) => p.side === "A") || [];
            const sideB =
              item.participants?.filter((p) => p.side === "B") || [];

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/rivalry/${item.id}` as any,
                  })
                }
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.typeBadge}>
                    {item.type === "single" ? "1v1 SINGLE" : "2v2 TAG TEAM"}
                  </Text>
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelText}>Nivel {item.level} / 4</Text>
                  </View>
                </View>

                <View style={styles.vsContainer}>
                  <View style={styles.sideCol}>
                    {sideA.map((p) => (
                      <Text key={p.id} style={styles.wrestlerText}>
                        {p.save_roster?.wrestlers?.name || "Desconocido"}
                      </Text>
                    ))}
                  </View>

                  <Text style={styles.vsText}>VS</Text>

                  <View style={styles.sideCol}>
                    {sideB.map((p) => (
                      <Text
                        key={p.id}
                        style={[styles.wrestlerText, { textAlign: "right" }]}
                      >
                        {p.save_roster?.wrestlers?.name || "Desconocido"}
                      </Text>
                    ))}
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
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.modalTitle}>Nueva Rivalidad</Text>

          <Text style={styles.inputLabel}>Tipo de Feudo:</Text>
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
            >
              <Text style={styles.typeBtnText}>1 v 1 Single</Text>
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
            >
              <Text style={styles.typeBtnText}>2 v 2 Tag Team</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>
            Selecciona Lado A ({selectedSideA.length}/
            {rivalryType === "single" ? 1 : 2}) y Lado B ({selectedSideB.length}
            /{rivalryType === "single" ? 1 : 2}):
          </Text>

          <View style={styles.rosterSelectionList}>
            {roster.map((item) => {
              const name = item.wrestlers?.name || "Desconocido";
              const inA = selectedSideA.includes(item.id);
              const inB = selectedSideB.includes(item.id);

              return (
                <View key={item.id} style={styles.rosterSelectRow}>
                  <Text style={styles.rosterSelectName}>{name}</Text>
                  <View style={styles.selectBtns}>
                    <TouchableOpacity
                      style={[styles.sideSelectBtn, inA && styles.sideAActive]}
                      onPress={() => handleSelectWrestler(item.id, "A")}
                    >
                      <Text style={styles.sideBtnText}>Lado A</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.sideSelectBtn, inB && styles.sideBActive]}
                      onPress={() => handleSelectWrestler(item.id, "B")}
                    >
                      <Text style={styles.sideBtnText}>Lado B</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowCreateModal(false)}
            >
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnSave}
              onPress={handleCreateRivalry}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>Crear Feudo</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: { color: "#FFF", marginTop: 12 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#FFF" },
  subtitle: { fontSize: 13, color: "#AAA", marginTop: 2 },
  btnCreate: {
    backgroundColor: "#E50914",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnCreateText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  tabRow: { flexDirection: "row", marginBottom: 16 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#333",
  },
  tabActive: { borderBottomColor: "#E50914" },
  tabText: { color: "#888", fontWeight: "bold", fontSize: 13 },
  tabTextActive: { color: "#FFF" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { color: "#777", fontSize: 14 },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  typeBadge: { color: "#E50914", fontWeight: "bold", fontSize: 12 },
  levelBadge: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  vsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  sideCol: { flex: 1 },
  wrestlerText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginVertical: 2,
  },
  vsText: {
    color: "#E50914",
    fontWeight: "900",
    fontSize: 16,
    marginHorizontal: 10,
  },

  /* MODAL CREAR */
  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 14,
    textAlign: "center",
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 8,
    fontWeight: "600",
  },
  typeToggleRow: { flexDirection: "row", marginBottom: 16 },
  typeBtn: {
    flex: 1,
    padding: 10,
    backgroundColor: "#2A2A2A",
    alignItems: "center",
    borderRadius: 8,
    marginRight: 6,
  },
  typeBtnActive: { backgroundColor: "#E50914" },
  typeBtnText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  rosterSelectionList: { maxHeight: 200, marginBottom: 16 },
  rosterSelectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
  },
  rosterSelectName: { color: "#FFF", fontSize: 13, flex: 1 },
  selectBtns: { flexDirection: "row" },
  sideSelectBtn: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 6,
  },
  sideAActive: { backgroundColor: "#007AFF" },
  sideBActive: { backgroundColor: "#DC3545" },
  sideBtnText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
});
