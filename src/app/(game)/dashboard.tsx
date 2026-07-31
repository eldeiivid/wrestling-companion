import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { supabase } from "../../lib/supabase";

interface SaveDetails {
  id: string;
  name: string;
  current_budget: number;
  current_week: number;
  season: number;
  enable_finances: boolean;
  brands?: {
    name: string;
    primary_color: string;
    logo_url?: string;
  };
  general_managers?: {
    name: string;
    image_url?: string;
  };
}

export default function DashboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveIdParam = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [saveData, setSaveData] = useState<SaveDetails | null>(null);

  const fetchSaveData = useCallback(async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/(auth)/login");
        return;
      }

      let query = supabase.from("save_files").select(`
          *,
          brands (name, primary_color, logo_url),
          general_managers (name, image_url)
        `);

      if (saveIdParam) {
        query = query.eq("id", saveIdParam);
      } else {
        query = query
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
      }

      const { data, error } = await query.limit(1).single();

      if (error) throw error;
      setSaveData(data);
    } catch (error: any) {
      console.error("Error cargando el Dashboard:", error.message);
      Alert.alert("Error", "No se pudo cargar la información de esta partida.");
    } finally {
      setLoading(false);
    }
  }, [saveIdParam]);

  useEffect(() => {
    fetchSaveData();
  }, [fetchSaveData]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando Universo...</Text>
      </View>
    );
  }

  const brandColor = saveData?.brands?.primary_color || "#E50914";
  const brandName = saveData?.brands?.name || "Mi Marca";
  const saveId = saveData?.id || saveIdParam;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 1. Tarjeta del General Manager */}
      <View style={[styles.brandCard, { borderLeftColor: brandColor }]}>
        <View>
          <Text style={styles.saveName}>{saveData?.name || "Mi Partida"}</Text>
          <Text style={styles.brandTitle}>{brandName}</Text>
          <Text style={styles.gmText}>
            GM: {saveData?.general_managers?.name || "General Manager"}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: brandColor }]}>
          <Text style={styles.badgeText}>ACTIVO</Text>
        </View>
      </View>

      {/* 2. Barra de Estado (Semana, Temporada y Presupuesto) */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Calendario</Text>
          <Text style={styles.statValue}>
            Temp. {saveData?.season || 1} • Sem. {saveData?.current_week || 1}
          </Text>
        </View>

        {saveData?.enable_finances && (
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Presupuesto</Text>
            <Text style={[styles.statValue, { color: "#4CAF50" }]}>
              ${(saveData?.current_budget || 0).toLocaleString()}
            </Text>
          </View>
        )}
      </View>

      {/* 3. Accesos Rápidos */}
      <Text style={styles.sectionTitle}>Gestión del Show</Text>

      <View style={styles.menuGrid}>
        <TouchableOpacity
          style={styles.menuCard}
          onPress={() =>
            router.push({
              pathname: "/(game)/roster" as any,
              params: { saveId },
            })
          }
        >
          <Text style={styles.menuIcon}>🤼‍♂️</Text>
          <Text style={styles.menuTitle}>Roster</Text>
          <Text style={styles.menuSubtitle}>
            Gestión de luchadores y contratos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuCard}
          onPress={() =>
            router.push({
              pathname: "/(game)/championships" as any,
              params: { saveId },
            })
          }
        >
          <Text style={styles.menuIcon}>🏆</Text>
          <Text style={styles.menuTitle}>Campeonatos</Text>
          <Text style={styles.menuSubtitle}>
            Títulos y linajes de campeones
          </Text>
        </TouchableOpacity>
      </View>

      {/* 4. Botón de Acción Principal */}
      <TouchableOpacity
        style={[styles.primaryButton, { backgroundColor: brandColor }]}
        onPress={() =>
          router.push({ pathname: "/(game)/show" as any, params: { saveId } })
        }
      >
        <Text style={styles.primaryButtonText}>🚀 PREPARAR SHOW / SIMULAR</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFF",
    marginTop: 12,
    fontSize: 16,
  },
  brandCard: {
    backgroundColor: "#1E1E1E",
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  saveName: {
    color: "#AAA",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  brandTitle: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "bold",
  },
  gmText: {
    color: "#BBB",
    fontSize: 14,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: "#1E1E1E",
    flex: 0.48,
    padding: 16,
    borderRadius: 12,
  },
  statLabel: {
    color: "#888",
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "600",
  },
  statValue: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 6,
  },
  sectionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  menuGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  menuCard: {
    backgroundColor: "#1E1E1E",
    flex: 0.48,
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  menuIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  menuTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  menuSubtitle: {
    color: "#777",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  primaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});
