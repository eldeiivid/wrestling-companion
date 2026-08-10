import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import { useRouter } from "expo-router";

export interface HOFHighlight {
  id: string;
  title: string; // ej: "Reinado más Largo", "Más Defensas", "Más Luchas 4⭐+"
  icon: string; // ej: "👑", "🛡️", "🥊", "🌟", "⭐"
  wrestlerName: string; // ej: "Roman Reigns"
  imageUrl?: string | null;
  statValue: string; // ej: "280 días", "14 defensas", "15 combates"
  detailText?: string; // ej: "Campeonato Universal" o "Líder del Roster"
}

interface Props {
  highlights?: HOFHighlight[];
  saveId?: string;
  brandColor?: string;
}

export default function HallOfFameWidget({
  highlights = [],
  saveId,
  brandColor = "#FFD700",
}: Props) {
  const router = useRouter();

  const handleGoToHOF = () => {
    router.push({
      pathname: "/(game)/hall-of-fame" as any,
      params: { saveId },
    });
  };

  return (
    <View style={styles.container}>
      {/* Encabezado del Widget */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.iconHeader}>🏛️</Text>
          <Text style={styles.title}>Hall of Fame & Récords</Text>
        </View>
        <TouchableOpacity onPress={handleGoToHOF}>
          <Text style={[styles.seeAllText, { color: brandColor }]}>
            Ver Todos →
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contenido / Carrusel de Récords Destacados */}
      {!highlights || highlights.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            🏆 Los récords históricos del Universo se registrarán a medida que
            avances en tus temporadas.
          </Text>
          <TouchableOpacity style={styles.btnExplore} onPress={handleGoToHOF}>
            <Text style={styles.btnExploreText}>🏛️ Abrir Salón de la Fama</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollList}
        >
          {highlights.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.card, { borderColor: brandColor }]}
              activeOpacity={0.8}
              onPress={handleGoToHOF}
            >
              {/* Badge del Récord */}
              <View style={styles.badgeRow}>
                <Text style={styles.recordIcon}>{item.icon}</Text>
                <Text style={styles.recordTitle} numberOfLines={1}>
                  {item.title}
                </Text>
              </View>

              {/* Avatar + Nombre del Poseedor */}
              <View style={styles.wrestlerRow}>
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitial}>
                      {item.wrestlerName?.charAt(0) || "★"}
                    </Text>
                  </View>
                )}

                <View style={styles.infoCol}>
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {item.wrestlerName || "Vacante"}
                  </Text>
                  <Text style={[styles.statValue, { color: brandColor }]}>
                    {item.statValue}
                  </Text>
                </View>
              </View>

              {item.detailText && (
                <Text style={styles.detailText} numberOfLines={1}>
                  {item.detailText}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 14 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconHeader: { fontSize: 18 },
  title: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  seeAllText: { fontSize: 13, fontWeight: "bold" },

  scrollList: { paddingHorizontal: 20, gap: 12 },
  card: {
    width: 220,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
    backgroundColor: "#121212",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  recordIcon: { fontSize: 14 },
  recordTitle: { color: "#AAA", fontSize: 11, fontWeight: "bold", flex: 1 },

  wrestlerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#333" },
  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitial: { color: "#FFD700", fontWeight: "bold", fontSize: 16 },

  infoCol: { flex: 1 },
  wrestlerName: { color: "#FFF", fontSize: 13, fontWeight: "bold" },
  statValue: { fontSize: 13, fontWeight: "bold", marginTop: 2 },
  detailText: { color: "#777", fontSize: 10, marginTop: 8 },

  emptyBox: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    alignItems: "center",
  },
  emptyText: {
    color: "#777",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 10,
  },
  btnExplore: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnExploreText: { color: "#FFD700", fontSize: 12, fontWeight: "bold" },
});
