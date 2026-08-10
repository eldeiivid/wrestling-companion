import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import {
  championshipService,
  SaveTitle,
} from "../../services/championshipService";

export default function ChampionshipsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [titles, setTitles] = useState<SaveTitle[]>([]);

  const loadTitles = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);
      const data = await championshipService.getSaveTitles(saveId);
      setTitles(data);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar los campeonatos.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useFocusEffect(
    useCallback(() => {
      loadTitles();
    }, [loadTitles]),
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando Campeonatos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerTop}>
        <Text style={styles.title}>Campeonatos de la Marca</Text>
        <Text style={styles.subtitle}>
          Títulos activos: <Text style={styles.countText}>{titles.length}</Text>
        </Text>
      </View>

      {titles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No hay campeonatos registrados en esta partida.
          </Text>
        </View>
      ) : (
        <FlatList
          data={titles}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          renderItem={({ item }) => {
            const beltImage = item.championships?.image_url;
            const champion1 = item.holder?.wrestlers;
            const champion2 = item.holder_2?.wrestlers;
            const isVacant = !champion1;

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/championship/${item.id}` as any,
                  })
                }
              >
                {/* Banner de la Imagen del Título */}
                <View style={styles.beltHeader}>
                  {beltImage ? (
                    <Image
                      source={{ uri: beltImage }}
                      style={styles.beltImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={{ fontSize: 32 }}>🏆</Text>
                  )}
                  <View style={styles.titleMetaBox}>
                    <Text style={styles.titleName}>{item.name}</Text>
                    <Text style={styles.typeBadge}>
                      {item.type?.toUpperCase() || "CAMPEONATO"}
                    </Text>
                  </View>
                </View>

                {/* Info del Campeón Actual */}
                <View style={styles.championBox}>
                  <View style={styles.champHeaderRow}>
                    <Text style={styles.champLabel}>CAMPEÓN ACTUAL:</Text>
                    <Text style={styles.defenseText}>
                      🛡️ {item.current_defenses} Defensas
                    </Text>
                  </View>

                  {isVacant ? (
                    <Text style={styles.vacantText}>⚠️ VACANTE</Text>
                  ) : (
                    <View style={styles.champInfoRow}>
                      {/* Avatares (Soporte para Parejas/Tag Team) */}
                      <View style={styles.avatarContainer}>
                        {champion1?.image_url ? (
                          <Image
                            source={{ uri: champion1.image_url }}
                            style={styles.miniAvatar}
                          />
                        ) : null}
                        {champion2?.image_url ? (
                          <Image
                            source={{ uri: champion2.image_url }}
                            style={[
                              styles.miniAvatar,
                              champion1?.image_url && styles.secondAvatarOffset,
                            ]}
                          />
                        ) : null}
                      </View>

                      {/* Nombre del / de los Campeones */}
                      <Text style={styles.champName} numberOfLines={2}>
                        {champion1?.name}
                        {champion2 ? ` & ${champion2.name}` : ""}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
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
  loadingText: { color: "#FFF", marginTop: 10 },
  headerTop: { marginBottom: 16 },
  title: { fontSize: 24, fontWeight: "bold", color: "#FFF" },
  subtitle: { fontSize: 13, color: "#AAA", marginTop: 2 },
  countText: { color: "#E50914", fontWeight: "bold" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: { color: "#888", fontSize: 14 },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  beltHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  beltImage: { width: 70, height: 50, marginRight: 12 },
  titleMetaBox: { flex: 1 },
  titleName: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  typeBadge: {
    color: "#E50914",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 2,
  },
  championBox: { backgroundColor: "#121212", padding: 10, borderRadius: 8 },
  champHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  champLabel: {
    color: "#777",
    fontSize: 10,
    fontWeight: "bold",
  },
  defenseText: { color: "#4CAF50", fontSize: 11, fontWeight: "bold" },
  vacantText: { color: "#FF9800", fontWeight: "bold", fontSize: 13 },
  champInfoRow: { flexDirection: "row", alignItems: "center" },
  avatarContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 10,
  },
  miniAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#333",
  },
  secondAvatarOffset: {
    marginLeft: -10, // Efecto solapado elegante para el segundo luchador
  },
  champName: { color: "#FFF", fontSize: 14, fontWeight: "bold", flex: 1 },
});
