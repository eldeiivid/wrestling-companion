import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  gameService,
  Wrestler,
  SaveRosterItem,
} from "../../services/gameService";

export default function DraftScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [availableWrestlers, setAvailableWrestlers] = useState<Wrestler[]>([]);
  const [draftedRoster, setDraftedRoster] = useState<SaveRosterItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingTab, setViewingTab] = useState<"available" | "drafted">(
    "available",
  );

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

  // Verificar si un luchador ya fue drafteado
  const isDrafted = (wrestlerId: number) => {
    return draftedRoster.some((item) => item.wrestler_id === wrestlerId);
  };

  const handleDraft = async (wrestler: Wrestler) => {
    try {
      await gameService.draftWrestlerToSave(saveId, wrestler);
      loadDraftData(); // Recargar datos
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

  const filteredWrestlers = availableWrestlers.filter((w) => {
    const matchesSearch = w.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    if (viewingTab === "drafted") {
      return matchesSearch && isDrafted(w.id);
    }
    return matchesSearch && !isDrafted(w.id);
  });

  const handleFinishDraft = () => {
    if (draftedRoster.length === 0) {
      Alert.alert(
        "Atención",
        "Debes draftear al menos 1 luchador para continuar.",
      );
      return;
    }
    Alert.alert(
      "¡Draft Completado!",
      `Has drafteado a ${draftedRoster.length} luchadores con contratos de 50 semanas. Pasemos a seleccionar los títulos de tu marca.`,
      [
        {
          text: "Continuar a Títulos",
          onPress: () =>
            router.push({ pathname: "/titles" as any, params: { saveId } }),
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 10 }}>
          Cargando luchadores...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Draft de la Partida</Text>
      <Text style={styles.subtitle}>
        Luchadores Seleccionados:{" "}
        <Text style={styles.countText}>{draftedRoster.length}</Text>
      </Text>

      {/* Selector de Pestañas */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            viewingTab === "available" && styles.activeTab,
          ]}
          onPress={() => setViewingTab("available")}
        >
          <Text style={styles.tabText}>
            Disponibles ({availableWrestlers.length - draftedRoster.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabButton,
            viewingTab === "drafted" && styles.activeTab,
          ]}
          onPress={() => setViewingTab("drafted")}
        >
          <Text style={styles.tabText}>Mi Roster ({draftedRoster.length})</Text>
        </TouchableOpacity>
      </View>

      {/* Buscador */}
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar luchador por nombre..."
        placeholderTextColor="#888"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Lista de Luchadores */}
      <FlatList
        data={filteredWrestlers}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const drafted = isDrafted(item.id);
          return (
            <View style={styles.wrestlerCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.wrestlerName}>{item.name}</Text>
                <Text style={styles.wrestlerDetails}>
                  {item.main_class} • {item.crowd.toUpperCase()} • In-Ring:{" "}
                  {item.ring_level}
                </Text>
              </View>

              {drafted ? (
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleUndraft(item.id)}
                >
                  <Text style={styles.buttonText}>Remover</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.draftButton}
                  onPress={() => handleDraft(item)}
                >
                  <Text style={styles.buttonText}>+ Draftear</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Botón Finalizar */}
      <TouchableOpacity style={styles.finishButton} onPress={handleFinishDraft}>
        <Text style={styles.finishButtonText}>
          Finalizar Draft e ir a Títulos
        </Text>
      </TouchableOpacity>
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
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFF",
    textAlign: "center",
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#AAA",
    textAlign: "center",
    marginBottom: 16,
  },
  countText: { color: "#E50914", fontWeight: "bold", fontSize: 18 },
  tabContainer: { flexDirection: "row", marginBottom: 12 },
  tabButton: {
    flex: 1,
    padding: 12,
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    borderRadius: 6,
    marginHorizontal: 4,
  },
  activeTab: { backgroundColor: "#E50914" },
  tabText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  searchInput: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 16,
  },
  wrestlerCard: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wrestlerName: { fontSize: 16, fontWeight: "bold", color: "#FFF" },
  wrestlerDetails: { fontSize: 12, color: "#888", marginTop: 4 },
  draftButton: {
    backgroundColor: "#28A745",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  removeButton: {
    backgroundColor: "#DC3545",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  buttonText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  finishButton: {
    backgroundColor: "#E50914",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  finishButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
