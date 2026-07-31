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
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  marketService,
  FreeAgent,
  SaveInfo,
} from "../../services/marketService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";

const WRESTLING_CLASSES = [
  "Todos",
  "striker",
  "cruiserweight",
  "powerhouse",
  "specialist",
  "giant",
];

export default function MarketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [saveInfo, setSaveInfo] = useState<SaveInfo | null>(null);
  const [freeAgents, setFreeAgents] = useState<FreeAgent[]>([]);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("Todos");

  // Modal & Formulario de Fichaje
  const [selectedWrestler, setSelectedWrestler] = useState<FreeAgent | null>(
    null,
  );
  const [contractWeeks, setContractWeeks] = useState("50");
  const [signingCost, setSigningCost] = useState("0");
  const [actionLoading, setActionLoading] = useState(false);

  // 1. Cargar Datos
  const loadMarketData = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);
      const [info, agents] = await Promise.all([
        marketService.getSaveInfo(saveId),
        marketService.getFreeAgents(saveId),
      ]);

      setSaveInfo(info);
      setFreeAgents(agents);
    } catch (error: any) {
      console.error("Error al cargar el Mercado:", error.message);
      Alert.alert("Error", "No se pudieron obtener los agentes libres.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  // 2. Filtrado local de Agentes Libres
  const filteredAgents = freeAgents.filter((agent) => {
    const matchesName = agent.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesClass =
      selectedClass === "Todos" ||
      agent.main_class?.toLowerCase() === selectedClass.toLowerCase();

    return matchesName && matchesClass;
  });

  // 3. Abrir Modal de Fichaje
  const handleOpenSignModal = (wrestler: FreeAgent) => {
    setSelectedWrestler(wrestler);
    setContractWeeks("50");
    setSigningCost("0");
  };

  // 4. Confirmar Contratación
  const handleConfirmSign = async () => {
    if (!selectedWrestler || !saveInfo) return;

    const weeksVal = parseInt(contractWeeks) || 0;
    const costVal = parseInt(signingCost) || 0;

    if (weeksVal <= 0) {
      Alert.alert("Atención", "Ingresa una cantidad válida de semanas.");
      return;
    }

    try {
      setActionLoading(true);

      await marketService.signWrestler({
        saveId: saveInfo.id,
        wrestler: selectedWrestler,
        contractWeeks: weeksVal,
        signingCost: costVal,
        enableFinances: saveInfo.enable_finances,
        currentBudget: saveInfo.current_budget,
      });

      Alert.alert(
        "¡Fichaje Completado! 🤝",
        `${selectedWrestler.name} ahora forma parte de tu Roster.`,
      );

      setSelectedWrestler(null);
      await loadMarketData(); // Recargar agentes libres y presupuesto
    } catch (error: any) {
      Alert.alert(
        "Error en el Fichaje",
        error.message || "No se pudo realizar la contratación.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Buscando Agentes Libres...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Info: Mercado & Presupuesto */}
      <View style={styles.headerBox}>
        <View>
          <Text style={styles.title}>Mercado de Fichajes</Text>
          <Text style={styles.subtitle}>
            Agentes Libres:{" "}
            <Text style={styles.highlightCount}>{freeAgents.length}</Text>
          </Text>
        </View>

        {saveInfo?.enable_finances && (
          <View style={styles.budgetBadge}>
            <Text style={styles.budgetLabel}>Presupuesto</Text>
            <Text style={styles.budgetValue}>
              ${(saveInfo.current_budget || 0).toLocaleString()}
            </Text>
          </View>
        )}
      </View>

      {/* Buscador */}
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar agente libre..."
        placeholderTextColor="#888"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Chips de Categorías / Clases */}
      <View style={styles.classChipsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {WRESTLING_CLASSES.map((cls) => {
            const isSelected = selectedClass === cls;
            return (
              <TouchableOpacity
                key={cls}
                style={[styles.classChip, isSelected && styles.classChipActive]}
                onPress={() => setSelectedClass(cls)}
              >
                <Text
                  style={[
                    styles.classChipText,
                    isSelected && styles.classChipTextActive,
                  ]}
                >
                  {cls}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Lista de Agentes Libres */}
      {filteredAgents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No hay agentes libres que coincidan con la búsqueda.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredAgents}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item }) => {
            const isFace = item.crowd === "face";

            return (
              <View style={styles.card}>
                {/* Avatar */}
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>🤼‍♂️</Text>
                  </View>
                )}

                {/* Info Principal */}
                <View style={styles.cardInfo}>
                  <Text style={styles.wrestlerName}>{item.name}</Text>
                  <Text style={styles.wrestlerClass}>
                    {item.main_class?.toUpperCase() || "FIGHTER"}
                  </Text>

                  <View style={styles.statsRow}>
                    <Text style={styles.statBadge}>
                      Ring: {item.ring_level || 50}
                    </Text>
                    <Text style={styles.statBadge}>Mic: {item.mic || 3}/5</Text>
                    <Text
                      style={[
                        styles.crowdBadge,
                        isFace ? styles.faceBadge : styles.heelBadge,
                      ]}
                    >
                      {item.crowd?.toUpperCase() || "FACE"}
                    </Text>
                  </View>
                </View>

                {/* Botón Contratar */}
                <TouchableOpacity
                  style={styles.btnSign}
                  onPress={() => handleOpenSignModal(item)}
                >
                  <Text style={styles.btnSignText}>Contratar</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}

      {/* ==================== MODAL DE FICHAJE ==================== */}
      <CustomBottomSheet
        visible={Boolean(selectedWrestler)}
        onClose={() => setSelectedWrestler(null)}
      >
        {selectedWrestler && (
          <View>
            <Text style={styles.modalTitle}>Fichar Luchador</Text>
            <Text style={styles.modalSub}>
              Configura las condiciones del contrato para{" "}
              <Text style={{ fontWeight: "bold", color: "#FFF" }}>
                {selectedWrestler.name}
              </Text>
            </Text>

            {/* Input: Semanas de Contrato */}
            <Text style={styles.inputLabel}>Semanas de Contrato:</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={contractWeeks}
              onChangeText={setContractWeeks}
            />

            {/* Input: Costo / Precio (Solo si Finanzas activas) */}
            {saveInfo?.enable_finances && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.inputLabel}>Costo del Fichaje ($):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={signingCost}
                  onChangeText={setSigningCost}
                />
                <Text style={styles.helperText}>
                  Presupuesto disponible: $
                  {(saveInfo.current_budget || 0).toLocaleString()}
                </Text>
              </View>
            )}

            {/* Acciones */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setSelectedWrestler(null)}
              >
                <Text style={styles.btnCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSave}
                onPress={handleConfirmSign}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.btnSaveText}>Confirmar Fichaje</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </CustomBottomSheet>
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
  loadingText: { color: "#FFF", marginTop: 12 },
  headerBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: "bold", color: "#FFF" },
  subtitle: { fontSize: 13, color: "#AAA", marginTop: 2 },
  highlightCount: { color: "#E50914", fontWeight: "bold" },
  budgetBadge: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#4CAF50",
    alignItems: "flex-end",
  },
  budgetLabel: { color: "#888", fontSize: 10, textTransform: "uppercase" },
  budgetValue: { color: "#4CAF50", fontSize: 14, fontWeight: "bold" },
  searchInput: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 12,
  },
  classChipsRow: {
    flexDirection: "row",
    marginBottom: 14,
  },
  classChip: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  classChipActive: { backgroundColor: "#E50914" },
  classChipText: { color: "#888", fontSize: 12, fontWeight: "bold" },
  classChipTextActive: { color: "#FFF" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { color: "#777", fontSize: 14, textAlign: "center" },
  card: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: { width: 55, height: 55, borderRadius: 28, marginRight: 12 },
  avatarPlaceholder: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 22 },
  cardInfo: { flex: 1 },
  wrestlerName: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  wrestlerClass: { color: "#AAA", fontSize: 11, marginVertical: 2 },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  statBadge: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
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
  btnSign: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnSignText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },

  /* MODAL */
  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 6,
    textAlign: "center",
  },
  modalSub: {
    color: "#AAA",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 16,
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  helperText: { color: "#4CAF50", fontSize: 11, marginTop: 4 },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
});
