import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../lib/supabase";

export default function SettingsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Datos de la partida
  const [saveName, setSaveName] = useState("");
  const [currentWeek, setCurrentWeek] = useState(1);
  const [season, setSeason] = useState(1);
  const [enableFinances, setEnableFinances] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [brandColor, setBrandColor] = useState("#E50914");

  // Preferencias globales de la app (Comentadas por el momento)
  // const [language, setLanguage] = useState<"es" | "en">("es");
  // const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");

  useEffect(() => {
    async function loadSaveDetails() {
      if (!saveId) return;
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("save_files")
          .select(
            `
            id,
            name,
            current_week,
            season,
            enable_finances,
            brands ( name, primary_color )
          `,
          )
          .eq("id", saveId)
          .single();

        if (error) throw error;

        if (data) {
          setSaveName(data.name || "");
          setCurrentWeek(data.current_week || 1);
          setSeason(data.season || 1);
          setEnableFinances(!!data.enable_finances);

          const brandObj = Array.isArray(data.brands)
            ? data.brands[0]
            : data.brands;
          setBrandName(brandObj?.name || "Universo");
          setBrandColor(brandObj?.primary_color || "#E50914");
        }
      } catch (err: any) {
        Alert.alert(
          "Error",
          err.message || "No se pudieron cargar los ajustes.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadSaveDetails();
  }, [saveId]);

  // Guardar Nombre de la Partida
  const handleSaveSettings = async () => {
    if (!saveName.trim()) {
      Alert.alert("Atención", "El nombre de la partida no puede estar vacío.");
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase
        .from("save_files")
        .update({
          name: saveName.trim(),
        })
        .eq("id", saveId);

      if (error) throw error;

      Alert.alert("Éxito", "Ajustes guardados correctamente.");
    } catch (err: any) {
      Alert.alert(
        "Error",
        err.message || "No se pudieron guardar los ajustes.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Salir de la partida actual al menú principal
  const handleExitToMenu = () => {
    Alert.alert(
      "🚪 Salir al Menú",
      "¿Deseas salir de esta partida y volver a la selección de guardados?",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Sí, Salir",
          onPress: () => {
            router.replace("/" as any); // Redirige al menú principal/lista de partidas
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>Cargando opciones...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <TouchableOpacity
        style={styles.btnBackContainer}
        onPress={() => router.back()}
      >
        <Text style={styles.btnBackText}>← Volver a la partida</Text>
      </TouchableOpacity>

      <Text style={styles.pageTitle}>⚙️ Configuración</Text>

      {/* 1. Información de la Partida */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>📁 Datos del Archivo Guardado</Text>

        <Text style={styles.inputLabel}>Nombre de la Partida:</Text>
        <TextInput
          style={styles.input}
          value={saveName}
          onChangeText={setSaveName}
          placeholder="Ej. Mi Modo GM"
          placeholderTextColor="#777"
        />

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Marca Seleccionada:</Text>
          <Text style={[styles.infoValue, { color: brandColor }]}>
            {brandName}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Progreso Actual:</Text>
          <Text style={styles.infoValue}>
            Semana {currentWeek} • Temporada {season}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Sistema de Finanzas:</Text>
          <Text
            style={[
              styles.infoValue,
              { color: enableFinances ? "#4CAF50" : "#888" },
            ]}
          >
            {enableFinances ? "Activado 💰" : "Desactivado 🚫"}
          </Text>
        </View>
      </View>

      {/* 2. Preferencias de la Aplicación (Comentadas por el momento) */}
      {/* <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>🌐 Preferencias de la App</Text>

        <Text style={styles.inputLabel}>Idioma de la App:</Text>
        <View style={styles.segmentedRow}>
          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              language === "es" && { backgroundColor: brandColor },
            ]}
            onPress={() => setLanguage("es")}
          >
            <Text
              style={[
                styles.segmentedText,
                language === "es" && styles.segmentedTextActive,
              ]}
            >
              🇲🇽 Español
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              language === "en" && { backgroundColor: brandColor },
            ]}
            onPress={() => setLanguage("en")}
          >
            <Text
              style={[
                styles.segmentedText,
                language === "en" && styles.segmentedTextActive,
              ]}
            >
              🇺🇸 English
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.inputLabel, { marginTop: 14 }]}>Tema Visual:</Text>
        <View style={styles.segmentedRow}>
          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              themeMode === "dark" && { backgroundColor: brandColor },
            ]}
            onPress={() => setThemeMode("dark")}
          >
            <Text
              style={[
                styles.segmentedText,
                themeMode === "dark" && styles.segmentedTextActive,
              ]}
            >
              🌙 Oscuro
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              themeMode === "light" && { backgroundColor: brandColor },
            ]}
            onPress={() => setThemeMode("light")}
          >
            <Text
              style={[
                styles.segmentedText,
                themeMode === "light" && styles.segmentedTextActive,
              ]}
            >
              ☀️ Claro
            </Text>
          </TouchableOpacity>
        </View>
      </View> 
      */}

      {/* Botón Guardar Nombre */}
      <TouchableOpacity
        style={[styles.btnSave, { backgroundColor: brandColor }]}
        onPress={handleSaveSettings}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.btnSaveText}>💾 Guardar Cambios</Text>
        )}
      </TouchableOpacity>

      {/* Botón Salir al Menú Principal */}
      <TouchableOpacity style={styles.btnExit} onPress={handleExitToMenu}>
        <Text style={styles.btnExitText}>🚪 Salir al Menú de Partidas</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#AAA", marginTop: 12 },
  scrollContent: { padding: 16, paddingBottom: 40 },

  btnBackContainer: { marginBottom: 12 },
  btnBackText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  pageTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
  },

  sectionCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 14,
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
  },
  infoLabel: { color: "#888", fontSize: 13 },
  infoValue: { color: "#FFF", fontSize: 13, fontWeight: "bold" },

  /* Botones Segmentados (Chips) - Reservados */
  segmentedRow: {
    flexDirection: "row",
    backgroundColor: "#2A2A2A",
    borderRadius: 8,
    padding: 4,
  },
  segmentedBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  segmentedText: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
  },
  segmentedTextActive: {
    color: "#FFF",
  },

  btnSave: {
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 12,
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },

  btnExit: {
    backgroundColor: "#2A2A2A",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#444",
  },
  btnExitText: { color: "#FFD700", fontWeight: "bold", fontSize: 14 },
});
