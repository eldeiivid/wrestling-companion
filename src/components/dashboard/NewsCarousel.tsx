import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  Image,
} from "react-native";
import { Newspaper, Radio, Calendar, User } from "lucide-react-native";
import { SaveNewsItem } from "../../services/dashboardService";
import { formatNewsItem } from "../../utils/newsFormatter";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

const { width } = Dimensions.get("window");
const CARD_WIDTH = width * 0.86;

interface Props {
  news: SaveNewsItem[];
}

export default function NewsCarousel({ news }: Props) {
  if (!news || news.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Newspaper
          size={24}
          color={baseColors.textMuted}
          style={{ marginBottom: 6 }}
        />
        <Text style={styles.emptyText}>SIN NOTICIAS RECIENTES EN LA MARCA</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Título de Sección HUD */}
      <View style={styles.sectionHeader}>
        <Newspaper size={16} color="#FFD700" />
        <Text style={styles.sectionTitle}>ÚLTIMAS NOTICIAS DE LA MARCA</Text>
      </View>

      <FlatList
        data={news}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + 14}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const info = formatNewsItem(item.type, item.metadata || {});
          const wrestlerImg =
            item.metadata?.wrestler_image ||
            item.metadata?.image_url ||
            item.metadata?.wrestlers?.image_url;

          const newsColor = info.color || DEFAULT_BRAND_COLOR;

          return (
            <View style={styles.newsCard}>
              {/* Contenido Principal de la Noticia */}
              <View style={styles.cardMain}>
                <View style={styles.cardHeader}>
                  {/* Badge de Categoria */}
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: `${newsColor}20`,
                        borderColor: `${newsColor}80`,
                      },
                    ]}
                  >
                    <Radio size={10} color={newsColor} />
                    <Text style={[styles.badgeText, { color: newsColor }]}>
                      {(info.badge || "BOLETÍN").toUpperCase()}
                    </Text>
                  </View>

                  {/* Semana */}
                  <View style={styles.weekTag}>
                    <Calendar size={10} color={baseColors.textMuted} />
                    <Text style={styles.weekText}>SEM. {item.week_number}</Text>
                  </View>
                </View>

                {/* Titular */}
                <Text style={styles.newsTitle} numberOfLines={2}>
                  {info.title.toUpperCase()}
                </Text>

                {/* Descripción */}
                <Text style={styles.newsDescription} numberOfLines={3}>
                  {info.description}
                </Text>
              </View>

              {/* RENDER / FOTO PROTAGÓNICA DEL LUCHADOR */}
              <View
                style={[
                  styles.wrestlerHeroFrame,
                  { borderColor: `${newsColor}60` },
                ]}
              >
                {wrestlerImg ? (
                  <Image
                    source={{ uri: wrestlerImg }}
                    style={styles.wrestlerHeroImg}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.wrestlerPlaceholder}>
                    <User size={32} color={baseColors.textMuted} />
                  </View>
                )}
                <View style={styles.wrestlerHeroOverlay} />
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm + 2,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
  },
  listContent: {
    paddingRight: spacing.lg,
  },

  /* TARJETA GLASSMÓRFICA BREAKING NEWS */
  newsCard: {
    width: CARD_WIDTH,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    padding: spacing.md,
    marginRight: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    minHeight: 130,
  },
  cardMain: {
    flex: 1,
    justifyContent: "center",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs + 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  weekTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  weekText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
  },
  newsTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    lineHeight: 18,
    marginBottom: 4,
  },
  newsDescription: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.4,
    lineHeight: 15,
  },

  /* RENDER/FOTO PROTAGÓNICA DEL LUCHADOR (88x110px) */
  wrestlerHeroFrame: {
    width: 88,
    height: 110,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "rgba(20, 20, 26, 0.9)",
    borderWidth: 1.5,
    position: "relative",
  },
  wrestlerHeroImg: {
    width: "100%",
    height: "100%",
  },
  wrestlerPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  wrestlerHeroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8, 8, 12, 0.15)",
  },

  /* ESTADO VACÍO */
  emptyCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginVertical: spacing.sm,
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    textAlign: "center",
  },
});
