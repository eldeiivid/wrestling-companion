import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { gameService, Brand, GeneralManager } from "../../services/gameService";

export default function NewGameScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [gms, setGms] = useState<GeneralManager[]>([]);

  // Campos del Formulario
  const [saveName, setSaveName] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);
  const [selectedGmId, setSelectedGmId] = useState<number | null>(null);
  const [enableFinances, setEnableFinances] = useState(false);
  const [initialBudget, setInitialBudget] = useState("5000000");

  useEffect(() => {
    loadCatalogs();
  }, []);

  const loadCatalogs = async () => {
    try {
      const { brands: fetchedBrands, gms: fetchedGms } =
        await gameService.getCatalogData();
      setBrands(fetchedBrands || []);
      setGms(fetchedGms || []);
      if (fetchedBrands && fetchedBrands.length > 0)
        setSelectedBrandId(fetchedBrands[0].id);
      if (fetchedGms && fetchedGms.length > 0)
        setSelectedGmId(fetchedGms[0].id);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar las marcas y GMs.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGame = async () => {
    if (!saveName.trim()) {
      Alert.alert("Error", "Por favor escribe un nombre para tu partida.");
      return;
    }
    if (!selectedBrandId || !selectedGmId) {
      Alert.alert("Error", "Debes seleccionar una marca y un General Manager.");
      return;
    }
    if (!user) {
      Alert.alert("Error", "Sesión no válida.");
      return;
    }

    setSubmitting(true);
    try {
      const newSave = await gameService.createSaveFile({
        userId: user.id,
        name: saveName.trim(),
        brandId: selectedBrandId,
        gmId: selectedGmId,
        enableFinances,
        initialBudget: enableFinances ? parseFloat(initialBudget) || 0 : 0,
      });

      Alert.alert("¡Éxito!", "Partida creada correctamente.", [
        {
          text: "Ir al Draft",
          onPress: () =>
            router.replace({
              pathname: "/draft" as any,
              params: { saveId: newSave.id },
            }),
        },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <Text style={styles.title}>Nueva Partida</Text>

      {/* Nombre de la partida */}
      <Text style={styles.label}>Nombre del Archivo / Partida:</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Mi Universo Raw 2026"
        placeholderTextColor="#888"
        value={saveName}
        onChangeText={setSaveName}
      />

      {/* Selector de Marca */}
      <Text style={styles.label}>Selecciona tu Marca:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalList}
      >
        {brands.map((brand) => (
          <TouchableOpacity
            key={brand.id}
            style={[
              styles.card,
              selectedBrandId === brand.id && {
                borderColor: brand.primary_color || "#E50914",
                borderWidth: 2,
              },
            ]}
            onPress={() => setSelectedBrandId(brand.id)}
          >
            <Text style={styles.cardText}>{brand.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Selector de General Manager */}
      <Text style={styles.label}>Selecciona tu General Manager:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalList}
      >
        {gms.map((gm) => (
          <TouchableOpacity
            key={gm.id}
            style={[styles.card, selectedGmId === gm.id && styles.selectedCard]}
            onPress={() => setSelectedGmId(gm.id)}
          >
            <Text style={styles.cardText}>{gm.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Switch de Finanzas */}
      <View style={styles.switchRow}>
        <Text style={styles.labelSwitch}>¿Activar Finanzas?</Text>
        <Switch
          value={enableFinances}
          onValueChange={setEnableFinances}
          trackColor={{ true: "#E50914" }}
        />
      </View>

      {/* Input de Presupuesto (Si Finanzas es true) */}
      {enableFinances && (
        <View>
          <Text style={styles.label}>Presupuesto Inicial ($):</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={initialBudget}
            onChangeText={setInitialBudget}
          />
        </View>
      )}

      {/* Botón Crear */}
      <TouchableOpacity
        style={styles.button}
        onPress={handleCreateGame}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>Crear Partida y Continuar</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 20 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFF",
    marginBottom: 20,
    textAlign: "center",
  },
  label: { fontSize: 16, color: "#BBB", marginTop: 16, marginBottom: 8 },
  input: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    padding: 14,
    borderRadius: 8,
    fontSize: 16,
  },
  horizontalList: { marginBottom: 10 },
  card: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 8,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#333",
    minWidth: 100,
    alignItems: "center",
  },
  selectedCard: { borderColor: "#E50914", borderWidth: 2 },
  cardText: { color: "#FFF", fontWeight: "bold" },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 16,
  },
  labelSwitch: { fontSize: 16, color: "#FFF" },
  button: {
    backgroundColor: "#E50914",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 24,
  },
  buttonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
