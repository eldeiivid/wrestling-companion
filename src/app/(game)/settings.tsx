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
import {
  ArrowLeft,
  Settings as SettingsIcon,
  Folder,
  Save,
  LogOut,
  Shield,
  Calendar,
  DollarSign,
} from "lucide-react-native";
import { supabase } from "../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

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
  const [brandColor, setBrandColor] = useState<string>(
    (params.brandColor as string) || DEFAULT_BRAND_COLOR,
  );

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

          setBrandName(brandObj?.name || "UNIVERSO");

          const dbColor = brandObj?.primary_color;
          if (dbColor) {
            setBrandColor(dbColor);
          }
        }
      } catch (err: any) {
        Alert.alert(
          "ERROR",
          err.message || "NO SE PUDIERON CARGAR LOS AJUSTES.",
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
      Alert.alert("ATENCIÓN", "EL NOMBRE DE LA PARTIDA NO PUEDE ESTAR VACÍO.");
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

      Alert.alert("ÉXITO", "AJUSTES GUARDADOS CORRECTAMENTE.");
    } catch (err: any) {
      Alert.alert(
        "ERROR",
        err.message || "NO SE PUDIERON GUARDAR LOS AJUSTES.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Salir de la partida actual al menú principal
  const handleExitToMenu = () => {
    Alert.alert(
      "SALIR AL MENÚ",
      "¿DESEAS SALIR DE ESTA PARTIDA Y VOLVER A LA SELECCIÓN DE GUARDADOS?",
      [
        {
          text: "CANCELAR",
          style: "cancel",
        },
        {
          text: "SÍ, SALIR",
          onPress: () => {
            router.replace("/" as any);
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO OPCIONES...</Text>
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
        activeOpacity={0.8}
      >
        <ArrowLeft size={16} color={brandColor} />
        <Text style={[styles.btnBackText, { color: brandColor }]}>
          VOLVER A LA PARTIDA
        </Text>
      </TouchableOpacity>

      <View style={styles.pageTitleRow}>
        <SettingsIcon size={22} color={brandColor} />
        <Text style={styles.pageTitle}>CONFIGURACIÓN</Text>
      </View>

      {/* 1. Información de la Partida */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionTitleRow}>
          <Folder size={16} color={brandColor} />
          <Text style={styles.sectionTitle}>DATOS DEL ARCHIVO GUARDADO</Text>
        </View>

        <Text style={styles.inputLabel}>NOMBRE DE LA PARTIDA:</Text>
        <TextInput
          style={styles.input}
          value={saveName}
          onChangeText={setSaveName}
          placeholder="EJ. MI MODO GM"
          placeholderTextColor={baseColors.textMuted}
        />

        <View style={styles.infoRow}>
          <View style={styles.infoLabelRow}>
            <Shield size={14} color={baseColors.textMuted} />
            <Text style={styles.infoLabel}>MARCA SELECCIONADA:</Text>
          </View>
          <Text style={[styles.infoValue, { color: brandColor }]}>
            {brandName.toUpperCase()}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabelRow}>
            <Calendar size={14} color={baseColors.textMuted} />
            <Text style={styles.infoLabel}>PROGRESO ACTUAL:</Text>
          </View>
          <Text style={styles.infoValue}>
            SEMANA {currentWeek} • TEMPORADA {season}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabelRow}>
            <DollarSign size={14} color={baseColors.textMuted} />
            <Text style={styles.infoLabel}>SISTEMA DE FINANZAS:</Text>
          </View>
          <Text
            style={[
              styles.infoValue,
              { color: enableFinances ? "#10B981" : baseColors.textMuted },
            ]}
          >
            {enableFinances ? "ACTIVADO" : "DESACTIVADO"}
          </Text>
        </View>
      </View>

      {/* Botón Guardar Nombre */}
      <TouchableOpacity
        style={[styles.btnSave, { backgroundColor: brandColor }]}
        onPress={handleSaveSettings}
        disabled={saving}
        activeOpacity={0.82}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <View style={styles.btnContentRow}>
            <Save size={16} color="#FFF" />
            <Text style={styles.btnSaveText}>GUARDAR CAMBIOS</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Botón Salir al Menú Principal */}
      <TouchableOpacity
        style={styles.btnExit}
        onPress={handleExitToMenu}
        activeOpacity={0.82}
      >
        <View style={styles.btnContentRow}>
          <LogOut size={16} color="#FFD700" />
          <Text style={styles.btnExitText}>SALIR AL MENÚ DE PARTIDAS</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 30,
  },

  btnBackContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.md,
  },
  btnBackText: {
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  pageTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.md,
  },
  pageTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },

  sectionCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  inputLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  infoLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
  },
  infoValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  btnContentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnSave: {
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  btnSaveText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },

  btnExit: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnExitText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
});
