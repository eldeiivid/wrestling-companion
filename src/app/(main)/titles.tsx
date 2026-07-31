import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  gameService,
  Championship,
  SaveRosterItem,
} from "../../services/gameService";

export default function TitlesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [championships, setChampionships] = useState<Championship[]>([]);
  const [draftedRoster, setDraftedRoster] = useState<SaveRosterItem[]>([]);

  // Estructura para guardar selección de campeones: { [championshipId]: rosterItemId | null }
  const [selectedTitles, setSelectedTitles] = useState<{
    [key: number]: boolean;
  }>({});
  const [assignedChampions, setAssignedChampions] = useState<{
    [key: number]: string | null;
  }>({});

  const loadData = useCallback(async () => {
    if (!saveId) return;
    try {
      setLoading(true);
      const [titlesData, rosterData] = await Promise.all([
        gameService.getAllChampionships(),
        gameService.getSaveRoster(saveId),
      ]);

      setChampionships(titlesData);
      setDraftedRoster(rosterData);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar los títulos ni el roster.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Alternar selección de un título
  const toggleSelectTitle = (championshipId: number) => {
    setSelectedTitles((prev) => {
      const nextState = { ...prev, [championshipId]: !prev[championshipId] };
      // Si desmarca el título, quitamos también el campeón asignado
      if (!nextState[championshipId]) {
        setAssignedChampions((prevChamps) => {
          const updated = { ...prevChamps };
          delete updated[championshipId];
          return updated;
        });
      }
      return nextState;
    });
  };

  // Seleccionar campeón inicial para un título
  const handleSelectChampion = (
    championshipId: number,
    rosterItemId: string | null,
  ) => {
    setAssignedChampions((prev) => ({
      ...prev,
      [championshipId]: rosterItemId,
    }));
  };

  // Finalizar configuración de títulos
  const handleSaveTitles = async () => {
    const selectedIds = Object.keys(selectedTitles).filter(
      (id) => selectedTitles[Number(id)],
    );

    if (selectedIds.length === 0) {
      Alert.alert("Atención", "Selecciona al menos 1 título para tu marca.");
      return;
    }

    setSubmitting(true);
    try {
      for (const idStr of selectedIds) {
        const champId = Number(idStr);
        const champObj = championships.find((c) => c.id === champId);
        const championRosterId = assignedChampions[champId] || null;

        if (champObj) {
          await gameService.addChampionshipToSave({
            saveId,
            championship: champObj,
            championRosterId,
          });
        }
      }

      Alert.alert(
        "¡Universo Configurado!",
        "Has drafteado tu Roster y configurado tus Títulos con éxito. ¡Bienvenido a tu Dashboard!",
        [
          {
            text: "Ir al Dashboard",
            onPress: () =>
              router.replace({
                pathname: "/(game)/dashboard" as any,
                params: { saveId },
              }),
          },
        ],
      );
    } catch (error: any) {
      Alert.alert("Error guardando títulos", error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 10 }}>
          Cargando catálogo de títulos...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Títulos de la Marca</Text>
      <Text style={styles.subtitle}>
        Selecciona los campeonatos activos y (opcionalmente) asigna su primer
        campeón.
      </Text>

      <FlatList
        data={championships}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const isSelected = !!selectedTitles[item.id];
          const selectedChampId = assignedChampions[item.id] || null;

          return (
            <View style={[styles.card, isSelected && styles.cardSelected]}>
              <TouchableOpacity
                style={styles.cardHeader}
                onPress={() => toggleSelectTitle(item.id)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.champName}>{item.name}</Text>
                  <Text style={styles.champType}>
                    {item.category.toUpperCase()} • {item.gender.toUpperCase()}{" "}
                    {item.is_mitb ? "• MITB" : ""}
                  </Text>
                </View>
                <View
                  style={[styles.checkbox, isSelected && styles.checkboxActive]}
                >
                  <Text style={styles.checkboxText}>
                    {isSelected ? "✓" : "+"}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Selector de Campeón si el título está activado */}
              {isSelected && (
                <View style={styles.championSelector}>
                  <Text style={styles.champLabel}>Asignar Primer Campeón:</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: 8 }}
                  >
                    {/* Opción Vacante */}
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        selectedChampId === null && styles.chipActive,
                      ]}
                      onPress={() => handleSelectChampion(item.id, null)}
                    >
                      <Text style={styles.chipText}>Vacante</Text>
                    </TouchableOpacity>

                    {/* Lista de Luchadores Drafteados */}
                    {draftedRoster.map((rosterItem) => {
                      const isActive = selectedChampId === rosterItem.id;
                      return (
                        <TouchableOpacity
                          key={rosterItem.id}
                          style={[styles.chip, isActive && styles.chipActive]}
                          onPress={() =>
                            handleSelectChampion(item.id, rosterItem.id)
                          }
                        >
                          <Text style={styles.chipText}>
                            {rosterItem.wrestlers?.name || "Luchador"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>
          );
        }}
      />

      <TouchableOpacity
        style={styles.finishButton}
        onPress={handleSaveTitles}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.finishButtonText}>
            Comenzar Partida / Ir al Dashboard
          </Text>
        )}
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
    fontSize: 14,
    color: "#AAA",
    textAlign: "center",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#333",
  },
  cardSelected: { borderColor: "#E50914" },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  champName: { fontSize: 16, fontWeight: "bold", color: "#FFF" },
  champType: { fontSize: 12, color: "#888", marginTop: 2 },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxActive: { backgroundColor: "#E50914" },
  checkboxText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  championSelector: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#333",
  },
  champLabel: { fontSize: 13, color: "#BBB" },
  chip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  chipActive: { backgroundColor: "#28A745" },
  chipText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  finishButton: {
    backgroundColor: "#E50914",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  finishButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
