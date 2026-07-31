import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { rivalryService, Rivalry } from "../../../services/rivalryService";

export default function RivalryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [rivalry, setRivalry] = useState<Rivalry | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Cargar Rivalidad por ID
  const fetchDetail = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      const data = await rivalryService.getRivalryById(id);
      setRivalry(data);
    } catch (error: any) {
      console.error("Error al cargar rivalidad:", error.message);
      Alert.alert("Error", error.message || "No se pudo cargar la rivalidad.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Cambiar Nivel de Intensidad
  const handleChangeLevel = async (delta: number) => {
    if (!rivalry) return;
    const newLevel = rivalry.level + delta;
    if (newLevel < 1 || newLevel > 4) return;

    try {
      setActionLoading(true);
      await rivalryService.updateLevel(rivalry.id, newLevel);
      setRivalry({ ...rivalry, level: newLevel });
    } catch (error: any) {
      Alert.alert("Error", "No se pudo actualizar el nivel.");
    } finally {
      setActionLoading(false);
    }
  };

  // Finalizar Rivalidad
  const handleEndRivalry = () => {
    if (!rivalry) return;

    Alert.alert(
      "Finalizar Rivalidad 🏁",
      "¿Estás seguro de que deseas dar por concluida esta rivalidad?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, Finalizar",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await rivalryService.endRivalry(rivalry.id);
              Alert.alert("Feudo Concluido", "La rivalidad se ha cerrado.");
              router.back();
            } catch (error: any) {
              Alert.alert("Error", "No se pudo finalizar la rivalidad.");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando feudo...</Text>
      </View>
    );
  }

  if (!rivalry) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF" }}>Rivalidad no encontrada.</Text>
      </View>
    );
  }

  const sideA = rivalry.participants?.filter((p) => p.side === "A") || [];
  const sideB = rivalry.participants?.filter((p) => p.side === "B") || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Botón Volver */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>← Volver a Rivalidades</Text>
      </TouchableOpacity>

      {/* Tag de Estado & Tipo */}
      <View style={styles.headerBadgeRow}>
        <Text style={styles.typeBadge}>
          {rivalry.type === "single"
            ? "FEUDO 1v1 SINGLE"
            : "FEUDO 2v2 TAG TEAM"}
        </Text>
        <View
          style={[
            styles.statusBadge,
            rivalry.is_active ? styles.statusActive : styles.statusEnded,
          ]}
        >
          <Text style={styles.statusText}>
            {rivalry.is_active ? "🟢 EN CURSO" : "🏁 FINALIZADA"}
          </Text>
        </View>
      </View>

      {/* HERO CARD: FACE TO FACE */}
      <View style={styles.heroCard}>
        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO A</Text>
          {sideA.map((p) => {
            const w = p.save_roster?.wrestlers;
            return (
              <View key={p.id} style={styles.wrestlerBox}>
                {w?.image_url ? (
                  <Image source={{ uri: w.image_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                  </View>
                )}
                <Text style={styles.wrestlerName}>{w?.name || "Luchador"}</Text>
                <Text style={styles.wrestlerStats}>
                  Ring {p.save_roster?.ring_level || 50} • Mic{" "}
                  {p.save_roster?.mic || 3}/5
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.vsBadge}>VS</Text>

        <View style={styles.heroSide}>
          <Text style={styles.sideTitle}>LADO B</Text>
          {sideB.map((p) => {
            const w = p.save_roster?.wrestlers;
            return (
              <View key={p.id} style={styles.wrestlerBox}>
                {w?.image_url ? (
                  <Image source={{ uri: w.image_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={{ fontSize: 24 }}>🤼‍♂️</Text>
                  </View>
                )}
                <Text style={styles.wrestlerName}>{w?.name || "Luchador"}</Text>
                <Text style={styles.wrestlerStats}>
                  Ring {p.save_roster?.ring_level || 50} • Mic{" "}
                  {p.save_roster?.mic || 3}/5
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* SECCIÓN 1: INTENSIDAD DEL FEUDO */}
      <Text style={styles.sectionTitle}>Nivel de Intensidad</Text>
      <View style={styles.levelCard}>
        <View style={styles.levelControls}>
          <TouchableOpacity
            style={[
              styles.btnLevel,
              rivalry.level <= 1 && styles.btnLevelDisabled,
            ]}
            onPress={() => handleChangeLevel(-1)}
            disabled={rivalry.level <= 1 || actionLoading || !rivalry.is_active}
          >
            <Text style={styles.btnLevelText}>-</Text>
          </TouchableOpacity>

          <View style={styles.levelInfo}>
            <Text style={styles.levelNumber}>Nivel {rivalry.level} / 4</Text>
            <Text style={styles.levelSub}>
              {rivalry.level === 1 && "🔥 Tibio (Semanas iniciales)"}
              {rivalry.level === 2 && "🔥🔥 Caliente (Interacciones en shows)"}
              {rivalry.level === 3 && "🔥🔥🔥 Intenso (Conflicto personal)"}
              {rivalry.level === 4 && "💥 BLAZING / CLIMAX (Pico para PPV)"}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.btnLevel,
              rivalry.level >= 4 && styles.btnLevelDisabled,
            ]}
            onPress={() => handleChangeLevel(1)}
            disabled={rivalry.level >= 4 || actionLoading || !rivalry.is_active}
          >
            <Text style={styles.btnLevelText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECCIÓN 2: INFORMACIÓN Y TIEMPO */}
      <Text style={styles.sectionTitle}>Estadísticas del Feudo</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Inició en</Text>
          <Text style={styles.statValue}>Semana {rivalry.created_at_week}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Duración</Text>
          <Text style={styles.statValue}>{rivalry.weeks_active} semanas</Text>
        </View>
      </View>

      {/* SECCIÓN 3: ACCIONES */}
      {rivalry.is_active && (
        <View style={styles.actionsBox}>
          <TouchableOpacity
            style={styles.btnEnd}
            onPress={handleEndRivalry}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnEndText}>🏁 Concluir Rivalidad</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  content: { padding: 16, paddingBottom: 40 },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#FFF", marginTop: 12 },
  backButton: { marginBottom: 16 },
  backButtonText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  headerBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  typeBadge: {
    color: "#AAA",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusActive: { backgroundColor: "#2E7D32" },
  statusEnded: { backgroundColor: "#444" },
  statusText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },

  /* HERO CARD */
  heroCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  heroSide: { flex: 1, alignItems: "center" },
  sideTitle: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 8,
  },
  wrestlerBox: { alignItems: "center", marginBottom: 8 },
  avatar: { width: 64, height: 60, borderRadius: 32, marginBottom: 6 },
  avatarPlaceholder: {
    width: 64,
    height: 60,
    borderRadius: 32,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  wrestlerName: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
    textAlign: "center",
  },
  wrestlerStats: { color: "#777", fontSize: 10, marginTop: 2 },
  vsBadge: {
    color: "#E50914",
    fontSize: 20,
    fontWeight: "900",
    marginHorizontal: 8,
  },

  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    marginTop: 10,
  },

  /* NIVEL */
  levelCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  levelControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnLevel: {
    backgroundColor: "#2A2A2A",
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnLevelDisabled: { opacity: 0.3 },
  btnLevelText: { color: "#FFF", fontSize: 22, fontWeight: "bold" },
  levelInfo: { flex: 1, alignItems: "center", paddingHorizontal: 10 },
  levelNumber: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  levelSub: {
    color: "#4CAF50",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    fontWeight: "600",
  },

  /* STATS GRID */
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statBox: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  statLabel: { color: "#888", fontSize: 11 },
  statValue: { color: "#FFF", fontSize: 15, fontWeight: "bold", marginTop: 4 },

  /* ACCIONES */
  actionsBox: { marginTop: 10 },
  btnEnd: {
    backgroundColor: "#C62828",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnEndText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
});
