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

  // 🚻 Filtro de Género dentro del Modal de Creación ("all" | "male" | "female")
  const [modalGenderFilter, setModalGenderFilter] = useState<
    "all" | "male" | "female"
  >("all");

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

  // Filtrar el Roster en el modal según el género seleccionado
  const rosterFilteredForModal = roster.filter((item) => {
    if (modalGenderFilter === "all") return true;
    const gender = item.wrestlers?.gender?.toLowerCase() || "male";
    return gender === modalGenderFilter;
  });

  // Identificar cuál es la rivalidad principal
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
            setModalGenderFilter("all");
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

            const isPrincipal =
              item.id === principalRivalryId && item.is_active;

            const getLevelLabel = (lvl: number) => {
              switch (lvl) {
                case 1:
                  return "Calentamiento";
                case 2:
                  return "Personal";
                case 3:
                  return "Violento";
                case 4:
                  return "Clímax / PPV";
                default:
                  return "Intenso";
              }
            };

            return (
              <TouchableOpacity
                style={[styles.card, isPrincipal && styles.cardPrincipal]}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/rivalry/${item.id}` as any,
                  })
                }
              >
                {/* Indicador de Rivalidad Principal */}
                {isPrincipal && (
                  <View style={styles.principalBadge}>
                    <Text style={styles.principalBadgeText}>
                      🔥 FEUDO PRINCIPAL
                    </Text>
                  </View>
                )}

                <View style={styles.cardHeader}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text style={styles.typeBadge}>
                      {item.type === "single" ? "1v1" : "2v2"} • Parte{" "}
                      {item.rivalry_number || 1}
                    </Text>
                  </View>

                  <View style={styles.cardHeaderRight}>
                    <Text style={styles.ratingStars}>
                      ⭐ {item.avgRating || "0.0"}
                    </Text>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>
                        Nv. {item.level}: {getLevelLabel(item.level)}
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
                          {wrestler?.image_url ? (
                            <Image
                              source={{ uri: wrestler.image_url }}
                              style={styles.wrestlerAvatar}
                            />
                          ) : (
                            <View style={styles.avatarPlaceholder}>
                              <Text style={styles.avatarText}>🤼</Text>
                            </View>
                          )}
                          <Text style={styles.wrestlerText} numberOfLines={1}>
                            {wrestler?.name || "Desconocido"}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <Text style={styles.vsText}>VS</Text>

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
                            {wrestler?.name || "Desconocido"}
                          </Text>
                          {wrestler?.image_url ? (
                            <Image
                              source={{ uri: wrestler.image_url }}
                              style={styles.wrestlerAvatar}
                            />
                          ) : (
                            <View style={styles.avatarPlaceholder}>
                              <Text style={styles.avatarText}>🤼</Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Footer de Feudo (Duración / Inicio) */}
                <View style={styles.cardFooter}>
                  <Text style={styles.footerText}>
                    📅 Inicio: Semana {item.created_at_week || 1}
                  </Text>
                  <Text style={styles.footerText}>
                    ⏳ Duración: {item.weeks_active || 0} sem. activas
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* ==================== MODAL: CREAR RIVALIDAD MEJORADO ==================== */}
      <CustomBottomSheet
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      >
        <View style={{ maxHeight: 520 }}>
          <Text style={styles.modalTitle}>🔥 Iniciar Nuevo Feudo</Text>

          {/* Selector de Tipo */}
          <Text style={styles.inputLabel}>Tipo de Enfrentamiento:</Text>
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

          {/* 🚻 Filtro de Género */}
          <Text style={styles.inputLabel}>Filtrar por Género:</Text>
          <View style={styles.genderFilterRow}>
            {[
              { id: "all", label: "Todos" },
              { id: "male", label: "Hombres" },
              { id: "female", label: "Mujeres" },
            ].map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[
                  styles.genderChip,
                  modalGenderFilter === g.id && styles.genderChipActive,
                ]}
                onPress={() => setModalGenderFilter(g.id as any)}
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
            Lado A:{" "}
            <Text style={{ color: "#007AFF" }}>{selectedSideA.length}</Text>/
            {rivalryType === "single" ? 1 : 2} | Lado B:{" "}
            <Text style={{ color: "#DC3545" }}>{selectedSideB.length}</Text>/
            {rivalryType === "single" ? 1 : 2}
          </Text>

          {/* Lista con Imágenes del Roster Mejorada */}
          <ScrollView
            style={styles.rosterSelectionList}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={true}
          >
            {rosterFilteredForModal.length === 0 ? (
              <Text style={styles.emptyRosterText}>
                No hay luchadores disponibles con este filtro.
              </Text>
            ) : (
              rosterFilteredForModal.map((item) => {
                const wrestler = item.wrestlers;
                const name = wrestler?.name || "Desconocido";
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
                      {imageUrl ? (
                        <Image
                          source={{ uri: imageUrl }}
                          style={styles.modalAvatar}
                        />
                      ) : (
                        <View style={styles.modalAvatarPlaceholder}>
                          <Text style={styles.avatarText}>🤼</Text>
                        </View>
                      )}
                      <View>
                        <Text style={styles.rosterSelectName}>{name}</Text>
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
                      >
                        <Text
                          style={[
                            styles.sideBtnText,
                            inA && styles.sideBtnTextActive,
                          ]}
                        >
                          Lado A
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.sideSelectBtn,
                          inB && styles.sideBActive,
                        ]}
                        onPress={() => handleSelectWrestler(item.id, "B")}
                      >
                        <Text
                          style={[
                            styles.sideBtnText,
                            inB && styles.sideBtnTextActive,
                          ]}
                        >
                          Lado B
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
        </View>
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

  /* Card Rivalidad Enriquecida */
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  cardPrincipal: {
    borderColor: "#FFD700",
    backgroundColor: "#1A1A16",
  },
  principalBadge: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  principalBadgeText: { color: "#000", fontSize: 9, fontWeight: "bold" },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  cardHeaderRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  typeBadge: { color: "#E50914", fontWeight: "bold", fontSize: 11 },
  ratingStars: { color: "#FFD700", fontSize: 11, fontWeight: "bold" },
  levelBadge: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },

  vsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  sideCol: { flex: 1, gap: 6 },
  wrestlerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  wrestlerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#333",
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 14 },
  wrestlerText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1,
  },
  vsText: {
    color: "#E50914",
    fontWeight: "900",
    fontSize: 16,
    marginHorizontal: 10,
  },

  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#282828",
    paddingTop: 8,
  },
  footerText: { color: "#888", fontSize: 11 },

  /* MODAL CREAR MEJORADO */
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  typeToggleRow: { flexDirection: "row", marginBottom: 10 },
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

  genderFilterRow: { flexDirection: "row", marginBottom: 10, gap: 6 },
  genderChip: {
    flex: 1,
    backgroundColor: "#2A2A2A",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  genderChipActive: {
    backgroundColor: "#444",
    borderWidth: 1,
    borderColor: "#777",
  },
  genderChipText: { color: "#888", fontSize: 11, fontWeight: "bold" },
  genderChipTextActive: { color: "#FFF" },

  selectionCounter: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    textAlign: "center",
  },

  rosterSelectionList: { maxHeight: 220, marginBottom: 12 },
  emptyRosterText: {
    color: "#AAA",
    textAlign: "center",
    marginVertical: 14,
    fontSize: 13,
  },
  rosterSelectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: "#181818",
    borderWidth: 1,
    borderColor: "#262626",
  },
  rosterSelectRowSelected: {
    backgroundColor: "#22221A",
    borderColor: "#444",
  },
  rosterSelectInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  modalAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#333",
  },
  modalAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  rosterSelectName: { color: "#FFF", fontSize: 13, fontWeight: "bold" },
  rosterSelectClass: { color: "#888", fontSize: 10 },
  selectBtns: { flexDirection: "row", gap: 4 },
  sideSelectBtn: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  sideAActive: { backgroundColor: "#007AFF" },
  sideBActive: { backgroundColor: "#DC3545" },
  sideBtnText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  sideBtnTextActive: { color: "#FFF", fontWeight: "900" },

  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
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
