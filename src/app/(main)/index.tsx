import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { gameService, SaveFile } from "../../services/gameService";

export default function HomeScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const [saveFiles, setSaveFiles] = useState<SaveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSaveFiles = useCallback(async () => {
    if (!user) {
      console.log("⚠️ No hay usuario en AuthContext");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log("📡 Pidiendo partidas...");
      const files = await gameService.getUserSaveFiles(user.id);
      setSaveFiles(files);
    } catch (error: any) {
      console.error("Error cargando partidas:", error);
      Alert.alert("Error", "No se pudieron cargar tus partidas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSaveFiles();
  }, [fetchSaveFiles]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSaveFiles();
  };

  // ✅ Ruta limpia hacia el Dashboard de la partida
  const handleSelectSave = (saveId: string) => {
    router.push({
      pathname: "/(game)/dashboard" as any,
      params: { saveId },
    });
  };

  // 🗑️ Eliminar partida guardada
  const handleDeleteSave = (saveId: string, saveName: string) => {
    Alert.alert(
      "Eliminar Partida 🗑️",
      `¿Estás seguro de que deseas eliminar la partida "${saveName}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await gameService.deleteSaveFile(saveId);
              // Filtrar de la lista local inmediatamente
              setSaveFiles((prev) => prev.filter((s) => s.id !== saveId));
              Alert.alert("Éxito", "La partida ha sido eliminada.");
            } catch (error: any) {
              console.error("Error al borrar partida:", error);
              Alert.alert("Error", "No se pudo eliminar la partida.");
            }
          },
        },
      ],
    );
  };

  const handleLogout = async () => {
    await signOut();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 12 }}>
          Cargando tus partidas...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Bienvenido GM,</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Tus Partidas Guardadas</Text>

      {saveFiles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>¡Aún no tienes partidas!</Text>
          <Text style={styles.emptySubtitle}>
            Crea tu primer Universo de Wrestling para gestionar tu marca,
            luchadores y rivalidades.
          </Text>
        </View>
      ) : (
        <FlatList
          data={saveFiles}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#E50914"
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.saveCard,
                { borderLeftColor: item.brands?.primary_color || "#E50914" },
              ]}
              onPress={() => handleSelectSave(item.id)}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.saveName}>{item.name}</Text>

                <View style={styles.headerBadges}>
                  <Text style={styles.brandBadge}>
                    {item.brands?.name || "Sin Marca"}
                  </Text>

                  {/* 🗑️ Botón para eliminar partida */}
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteSave(item.id, item.name)}
                  >
                    <Text style={styles.deleteButtonText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.cardDetails}>
                <Text style={styles.detailText}>
                  GM:{" "}
                  <Text style={styles.detailHighlight}>
                    {item.general_managers?.name || "Desconocido"}
                  </Text>
                </Text>
                <Text style={styles.detailText}>
                  Temporada {item.season} • Semana {item.current_week}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity
        style={styles.newGameButton}
        onPress={() => router.push("/new-game" as any)}
      >
        <Text style={styles.newGameButtonText}>+ Crear Nueva Partida</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    padding: 20,
    paddingTop: 50,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
    marginTop: 10,
  },
  welcomeText: { fontSize: 14, color: "#AAA" },
  userEmail: { fontSize: 18, fontWeight: "bold", color: "#FFF" },
  logoutButton: {
    backgroundColor: "#333",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFF",
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFF",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#888",
    textAlign: "center",
    lineHeight: 20,
  },
  saveCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  saveName: { fontSize: 18, fontWeight: "bold", color: "#FFF", flex: 1 },
  headerBadges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandBadge: {
    backgroundColor: "#333",
    color: "#FFF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 12,
  },
  deleteButton: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: "#2A2A2A",
  },
  deleteButtonText: {
    fontSize: 14,
  },
  cardDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  detailText: { fontSize: 14, color: "#AAA" },
  detailHighlight: { color: "#FFF", fontWeight: "bold" },
  newGameButton: {
    backgroundColor: "#E50914",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  newGameButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
});
