import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";

interface Props {
  champions: any[];
  currentWeek: number;
  brandColor: string;
}

export default function ChampionsWidget({
  champions,
  currentWeek,
  brandColor,
}: Props) {
  const [selectedChampion, setSelectedChampion] = useState<any | null>(null);

  if (!champions || champions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.sectionTitle}>🏆 Campeones Actuales</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {" "}
            No hay campeones coronados en esta marca.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>🏆 Campeones Actuales</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {champions.map((title) => {
          const holderName = title.holder?.wrestlers?.name || "Vacante";
          const holder2Name = title.holder_2?.wrestlers?.name;
          const fullHolderName = holder2Name
            ? `${holderName} & ${holder2Name}`
            : holderName;
          const holderImage = title.holder?.wrestlers?.image_url;

          // Semanas de reinado acumuladas
          const weeksReign = Math.max(
            0,
            currentWeek - (title.won_in_week || currentWeek),
          );

          // Obtener el número de reinado actual
          const activeReign =
            title.title_reigns?.[title.title_reigns.length - 1];
          const reignNumber = activeReign?.reign_number || 1;

          return (
            <TouchableOpacity
              key={title.id}
              style={[styles.card, { borderTopColor: brandColor }]}
              activeOpacity={0.8}
              onPress={() =>
                setSelectedChampion({
                  ...title,
                  weeksReign,
                  reignNumber,
                  fullHolderName,
                })
              }
            >
              <View style={styles.cardHeader}>
                <Text style={styles.badgeCategory}>
                  {(title.type || "Título").toUpperCase()}
                </Text>
                <Text style={styles.reignBadge}>
                  {reignNumber === 1
                    ? "1er Reinado"
                    : `${reignNumber}° Reinado`}
                </Text>
              </View>

              <Text style={styles.titleName} numberOfLines={1}>
                {title.name}
              </Text>

              <View style={styles.championInfoRow}>
                {holderImage ? (
                  <Image
                    source={{ uri: holderImage }}
                    style={styles.championAvatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitial}>
                      {holderName.charAt(0)}
                    </Text>
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={styles.holderName} numberOfLines={1}>
                    {fullHolderName}
                  </Text>
                  <Text style={styles.statsSubtext}>
                    ⏳ {weeksReign} sem. • 🛡️ {title.current_defenses || 0} def.
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 📜 MODAL CON EL HISTORIAL Y DESGLOSE DEL REINADO */}
      {selectedChampion && (
        <Modal
          visible={!!selectedChampion}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setSelectedChampion(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalCategory}>
                {(selectedChampion.type || "CINTURÓN").toUpperCase()}
              </Text>
              <Text style={styles.modalTitleName}>{selectedChampion.name}</Text>

              <View style={styles.modalAvatarBox}>
                {selectedChampion.holder?.wrestlers?.image_url ? (
                  <Image
                    source={{
                      uri: selectedChampion.holder.wrestlers.image_url,
                    }}
                    style={styles.modalAvatar}
                  />
                ) : (
                  <View style={styles.modalAvatarPlaceholder}>
                    <Text style={styles.modalAvatarInitial}>
                      {selectedChampion.fullHolderName.charAt(0)}
                    </Text>
                  </View>
                )}
                <Text style={styles.modalHolderName}>
                  {selectedChampion.fullHolderName}
                </Text>
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statBoxValue}>
                    {selectedChampion.reignNumber === 1
                      ? "1er"
                      : `${selectedChampion.reignNumber}°`}
                  </Text>
                  <Text style={styles.statBoxLabel}>Reinado</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statBoxValue}>
                    {selectedChampion.weeksReign} sem.
                  </Text>
                  <Text style={styles.statBoxLabel}>Duración</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statBoxValue}>
                    {selectedChampion.current_defenses || 0}
                  </Text>
                  <Text style={styles.statBoxLabel}>Defensas</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnCloseModal}
                onPress={() => setSelectedChampion(null)}
              >
                <Text style={styles.btnCloseText}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 14 },
  sectionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  scrollList: { paddingHorizontal: 20, gap: 12 },
  card: {
    width: 220,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    borderTopWidth: 4,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  badgeCategory: { color: "#E50914", fontSize: 10, fontWeight: "bold" },
  reignBadge: { color: "#FFD700", fontSize: 10, fontWeight: "bold" },
  titleName: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 10,
  },
  championInfoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  championAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#333",
  },
  avatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#444",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitial: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  holderName: { color: "#DDD", fontSize: 13, fontWeight: "bold" },
  statsSubtext: { color: "#888", fontSize: 11, marginTop: 2 },
  emptyCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    alignItems: "center",
  },
  emptyText: { color: "#777", fontSize: 13 },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  modalCategory: { color: "#E50914", fontSize: 12, fontWeight: "bold" },
  modalTitleName: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 4,
    textAlign: "center",
  },
  modalAvatarBox: { alignItems: "center", marginVertical: 16 },
  modalAvatar: { width: 70, height: 70, borderRadius: 35, marginBottom: 8 },
  modalAvatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#444",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  modalAvatarInitial: { color: "#FFF", fontSize: 24, fontWeight: "bold" },
  modalHolderName: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginVertical: 14,
    backgroundColor: "#161616",
    padding: 12,
    borderRadius: 12,
  },
  statBox: { alignItems: "center", flex: 1 },
  statBoxValue: { color: "#FFD700", fontSize: 15, fontWeight: "bold" },
  statBoxLabel: { color: "#888", fontSize: 11, marginTop: 2 },
  btnCloseModal: {
    backgroundColor: "#333",
    width: "100%",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  btnCloseText: { color: "#FFF", fontWeight: "bold" },
});
