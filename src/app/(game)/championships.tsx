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
import { Trophy, Shield, User } from "lucide-react-native";
import {
  championshipService,
  SaveTitle,
} from "../../services/championshipService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function ChampionshipsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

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
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO CAMPEONATOS...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerTop}>
        <Text style={styles.title}>CAMPEONATOS DE LA MARCA</Text>
        <Text style={styles.subtitle}>
          TÍTULOS ACTIVOS:{" "}
          <Text style={[styles.countText, { color: brandColor }]}>
            {titles.length}
          </Text>
        </Text>
      </View>

      {titles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Trophy
            size={32}
            color={baseColors.textMuted}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyText}>
            NO HAY CAMPEONATOS REGISTRADOS EN ESTA PARTIDA.
          </Text>
        </View>
      ) : (
        <FlatList
          data={titles}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            const beltImage = item.championships?.image_url;
            const champion1 = item.holder?.wrestlers;
            const champion2 = item.holder_2?.wrestlers;
            const isVacant = !champion1;

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.88}
                onPress={() =>
                  router.push({
                    pathname: `/(game)/championship/${item.id}` as any,
                    params: { saveId, brandColor },
                  })
                }
              >
                {/* 🏆 RENDER GIGANTE DEL CINTURÓN */}
                <View style={styles.beltHeader}>
                  <View style={styles.beltFrame}>
                    {beltImage ? (
                      <Image
                        source={{ uri: beltImage }}
                        style={styles.beltImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Trophy size={48} color="#FFD700" />
                    )}
                  </View>
                  <View style={styles.titleMetaBox}>
                    <Text style={[styles.typeBadge, { color: brandColor }]}>
                      {item.type?.toUpperCase() || "CAMPEONATO"}
                    </Text>
                    <Text style={styles.titleName} numberOfLines={1}>
                      {item.name.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* 🤼 RENDER GIGANTE DE LOS CAMPEONES (ESTILO CROMO) */}
                <View style={styles.championBox}>
                  <View style={styles.champHeaderRow}>
                    <Text style={styles.champLabel}>CAMPEÓN ACTUAL:</Text>
                    <View style={styles.defensePill}>
                      <Shield size={10} color="#10B981" />
                      <Text style={styles.defenseText}>
                        {item.current_defenses || 0} DEFENSAS
                      </Text>
                    </View>
                  </View>

                  {isVacant ? (
                    <View style={styles.vacantBox}>
                      <Text style={styles.vacantText}>⚠️ TÍTULO VACANTE</Text>
                    </View>
                  ) : (
                    <View style={styles.champsDisplayRow}>
                      {/* Campeón 1 */}
                      <View style={styles.largeAvatarCard}>
                        {champion1?.image_url ? (
                          <Image
                            source={{ uri: champion1.image_url }}
                            style={styles.largeAvatarImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.avatarPlaceholder}>
                            <User size={28} color={baseColors.textMuted} />
                          </View>
                        )}
                        <View style={styles.champNameFooter}>
                          <Text style={styles.champNameText} numberOfLines={1}>
                            {champion1?.name?.toUpperCase() || "LUCHADOR"}
                          </Text>
                        </View>
                      </View>

                      {/* Campeón 2 (Si es Tag Team / Parejas) */}
                      {champion2 && (
                        <View style={styles.largeAvatarCard}>
                          {champion2?.image_url ? (
                            <Image
                              source={{ uri: champion2.image_url }}
                              style={styles.largeAvatarImg}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.avatarPlaceholder}>
                              <User size={28} color={baseColors.textMuted} />
                            </View>
                          )}
                          <View style={styles.champNameFooter}>
                            <Text
                              style={styles.champNameText}
                              numberOfLines={1}
                            >
                              {champion2?.name?.toUpperCase() || "LUCHADOR"}
                            </Text>
                          </View>
                        </View>
                      )}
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
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  center: {
    flex: 1,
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
  headerTop: {
    marginBottom: spacing.md,
  },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 10,
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginTop: 2,
  },
  countText: {
    fontWeight: typography.weights.heavy,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1,
  },

  /* TARJETA DE CAMPEONATO PROTAGÓNICA */
  card: {
    backgroundColor: "rgba(16, 16, 22, 0.88)",
    borderRadius: 18,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.4)", // Borde dorado de campeonato
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  beltHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  beltFrame: {
    width: 100,
    height: 70,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  beltImage: {
    width: "90%",
    height: "90%",
  },
  titleMetaBox: {
    flex: 1,
  },
  typeBadge: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  titleName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* CAJA DE CAMPEONES */
  championBox: {
    backgroundColor: "rgba(10, 10, 14, 0.9)",
    padding: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  champHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  champLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  defensePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    gap: 4,
  },
  defenseText: {
    color: "#10B981",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  vacantBox: {
    paddingVertical: 16,
    alignItems: "center",
  },
  vacantText: {
    color: "#FF9800",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },

  /* CROMOS DE LOS CAMPEONES (GRAN TAMAÑO) */
  champsDisplayRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.md,
  },
  largeAvatarCard: {
    width: 110,
    height: 140,
    backgroundColor: "rgba(20, 20, 28, 0.95)",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.5)",
    justifyContent: "space-between",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  largeAvatarImg: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  champNameFooter: {
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 215, 0, 0.3)",
    zIndex: 10,
  },
  champNameText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
});
