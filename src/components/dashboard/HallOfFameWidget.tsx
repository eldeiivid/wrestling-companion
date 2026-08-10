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
import {
  Award,
  Trophy,
  Shield,
  Flame,
  Star,
  User,
  ChevronRight,
} from "lucide-react-native";
import { baseColors, spacing, typography } from "@/theme";

export interface HOFHighlight {
  id: string;
  title: string; // ej: "Reinado más Largo", "Más Defensas", "Más Luchas 4⭐+"
  icon: string; // "record-defenses" | "record-days" | "record-wins" | "record-stars" u otro identificador/ícono
  wrestlerName: string;
  imageUrl?: string | null;
  statValue: string;
  detailText?: string;
}

interface Props {
  highlights?: HOFHighlight[];
  saveId?: string;
  brandColor?: string;
}

// Helper para renderizar el ícono adecuado según el id/ícono del récord
function RecordIcon({ type }: { type: string }) {
  switch (type) {
    case "record-defenses":
    case "🛡️":
      return <Shield size={12} color="#FFD700" />;
    case "record-days":
    case "👑":
      return <Trophy size={12} color="#FFD700" />;
    case "record-wins":
    case "🥊":
      return <Flame size={12} color="#FFD700" />;
    case "record-stars":
    case "🌟":
    case "⭐":
      return <Star size={12} color="#FFD700" fill="#FFD700" />;
    default:
      return <Award size={12} color="#FFD700" />;
  }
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
          <Award size={16} color="#FFD700" />
          <Text style={styles.title}>HALL OF FAME & RÉCORDS</Text>
        </View>

        <TouchableOpacity
          onPress={handleGoToHOF}
          style={styles.seeAllBtn}
          activeOpacity={0.8}
        >
          <Text style={[styles.seeAllText, { color: brandColor }]}>
            VER TODOS
          </Text>
          <ChevronRight size={14} color={brandColor} />
        </TouchableOpacity>
      </View>

      {/* Contenido / Carrusel de Récords Destacados */}
      {!highlights || highlights.length === 0 ? (
        <View style={styles.emptyBox}>
          <Award
            size={28}
            color={baseColors.textMuted}
            style={{ marginBottom: 6 }}
          />
          <Text style={styles.emptyText}>
            LOS RÉCORDS HISTÓRICOS DEL UNIVERSO SE REGISTRARÁN A MEDIDA QUE
            AVANCES EN TUS TEMPORADAS.
          </Text>
          <TouchableOpacity
            style={styles.btnExplore}
            onPress={handleGoToHOF}
            activeOpacity={0.82}
          >
            <Award size={14} color="#FFD700" />
            <Text style={styles.btnExploreText}>ABRIR SALÓN DE LA FAMA</Text>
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
              style={[styles.card, { borderColor: `${brandColor}60` }]}
              activeOpacity={0.82}
              onPress={handleGoToHOF}
            >
              {/* Badge del Récord */}
              <View style={styles.badgeRow}>
                <RecordIcon type={item.id || item.icon} />
                <Text style={styles.recordTitle} numberOfLines={1}>
                  {item.title.toUpperCase()}
                </Text>
              </View>

              {/* Avatar + Nombre del Poseedor */}
              <View style={styles.wrestlerRow}>
                <View style={styles.avatarFrame}>
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <User size={18} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                <View style={styles.infoCol}>
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {(item.wrestlerName || "VACANTE").toUpperCase()}
                  </Text>
                  <Text style={[styles.statValue, { color: brandColor }]}>
                    {item.statValue.toUpperCase()}
                  </Text>
                </View>
              </View>

              {item.detailText && (
                <Text style={styles.detailText} numberOfLines={1}>
                  {item.detailText.toUpperCase()}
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
  container: {
    marginVertical: spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm + 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  seeAllText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  scrollList: {
    gap: 12,
  },
  card: {
    width: 230,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.35)", // Borde dorado tenue
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.sm,
    backgroundColor: "rgba(255, 215, 0, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  recordTitle: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    flex: 1,
  },

  wrestlerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarFrame: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#FFD700",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  infoCol: {
    flex: 1,
  },
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  detailText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
    marginTop: spacing.xs + 2,
  },

  emptyBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  btnExplore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.4)",
  },
  btnExploreText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
});
