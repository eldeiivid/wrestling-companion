import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
} from "react-native";

interface Props {
  rivalries: any[];
  brandColor: string;
}

export default function RivalriesWidget({ rivalries, brandColor }: Props) {
  const [selectedFeud, setSelectedFeud] = useState<any | null>(null);

  if (!rivalries || rivalries.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.sectionTitle}>🔥 Rivalidades Activas</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            🏛️ No hay feudos activos en este momento.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>🔥 Rivalidades Destacadas</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {rivalries.map((feud) => {
          // Extraer nombres del Lado A y Lado B
          const nameA =
            feud.sideA
              ?.map((p: any) => p.roster?.wrestlers?.name)
              .filter(Boolean)
              .join(" & ") || "Lado A";

          const nameB =
            feud.sideB
              ?.map((p: any) => p.roster?.wrestlers?.name)
              .filter(Boolean)
              .join(" & ") || "Lado B";

          const imageA = feud.sideA?.[0]?.roster?.wrestlers?.image_url;
          const imageB = feud.sideB?.[0]?.roster?.wrestlers?.image_url;

          return (
            <TouchableOpacity
              key={feud.id}
              style={[styles.card, { borderLeftColor: brandColor }]}
              activeOpacity={0.8}
              onPress={() => setSelectedFeud({ ...feud, nameA, nameB })}
            >
              {/* Nivel de Heat / Intensidad */}
              <View style={styles.heatBadgeBox}>
                <Text style={styles.heatBadgeText}>
                  🔥 NIVEL {feud.level || 1}
                </Text>
                <Text style={styles.weeksText}>
                  ⏳ {feud.weeksActive || 0} sem.
                </Text>
              </View>

              {/* Enfrentamiento Visores */}
              <View style={styles.versusRow}>
                {/* Lado A */}
                <View style={styles.wrestlerCol}>
                  {imageA ? (
                    <Image source={{ uri: imageA }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.initialText}>{nameA.charAt(0)}</Text>
                    </View>
                  )}
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {nameA}
                  </Text>
                </View>

                <Text style={styles.vsBadge}>VS</Text>

                {/* Lado B */}
                <View style={styles.wrestlerCol}>
                  {imageB ? (
                    <Image source={{ uri: imageB }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.initialText}>{nameB.charAt(0)}</Text>
                    </View>
                  )}
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {nameB}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 📜 MODAL DETALLE DE RIVALIDAD */}
      {selectedFeud && (
        <Modal
          visible={!!selectedFeud}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setSelectedFeud(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>🔥 Detalle del Feudo</Text>

              <View style={styles.modalVersusBox}>
                <Text style={styles.modalVersusText}>
                  {selectedFeud.nameA} vs. {selectedFeud.nameB}
                </Text>
                <Text style={styles.modalHeatText}>
                  Intensidad: 🔥 Nivel {selectedFeud.level} •{" "}
                  {selectedFeud.weeksActive} Semanas en curso
                </Text>
              </View>

              <TouchableOpacity
                style={styles.btnCloseModal}
                onPress={() => setSelectedFeud(null)}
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
    width: 240,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
  },
  heatBadgeBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  heatBadgeText: { color: "#FF5722", fontSize: 11, fontWeight: "bold" },
  weeksText: { color: "#888", fontSize: 11 },
  versusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wrestlerCol: { alignItems: "center", flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#333" },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#444",
    justifyContent: "center",
    alignItems: "center",
  },
  initialText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  wrestlerName: {
    color: "#DDD",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 6,
    textAlign: "center",
  },
  vsBadge: {
    color: "#E50914",
    fontWeight: "900",
    fontSize: 13,
    marginHorizontal: 4,
  },
  emptyCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    alignItems: "center",
  },
  emptyText: { color: "#777", fontSize: 13 },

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
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  modalVersusBox: { alignItems: "center", marginVertical: 10 },
  modalVersusText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  modalHeatText: { color: "#FF5722", fontSize: 13, marginTop: 6 },
  btnCloseModal: {
    backgroundColor: "#333",
    width: "100%",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 16,
  },
  btnCloseText: { color: "#FFF", fontWeight: "bold" },
});
