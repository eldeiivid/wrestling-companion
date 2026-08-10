import React from "react";
import { View, Text, StyleSheet, FlatList, Dimensions } from "react-native";
import { SaveNewsItem } from "../../services/dashboardService";
import { formatNewsItem } from "../../utils/newsFormatter";

const { width } = Dimensions.get("window");
const CARD_WIDTH = width * 0.82;

interface Props {
  news: SaveNewsItem[];
}

export default function NewsCarousel({ news }: Props) {
  if (!news || news.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>
          📰 Sin noticias recientes en la marca.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>📰 Últimas Noticias</Text>
      <FlatList
        data={news}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + 12}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 16 }}
        renderItem={({ item }) => {
          const info = formatNewsItem(item.type, item.metadata || {});

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.badge, { backgroundColor: info.color }]}>
                  <Text style={styles.badgeText}>{info.badge}</Text>
                </View>

                <Text style={styles.weekText}>Semana {item.week_number}</Text>
              </View>

              <Text style={styles.newsTitle}>{info.title}</Text>
              <Text style={styles.newsDescription} numberOfLines={3}>
                {info.description}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 12 },
  sectionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginRight: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#E50914",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },
  weekText: { color: "#888", fontSize: 11, fontWeight: "600" },
  newsTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 4,
  },
  newsDescription: { color: "#AAA", fontSize: 12, lineHeight: 17 },
  emptyCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 12,
    alignItems: "center",
  },
  emptyText: { color: "#777", fontSize: 13 },
});
