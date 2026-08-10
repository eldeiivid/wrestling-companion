import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Flame, Clock, Swords, User, X } from "lucide-react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface Props {
  rivalries: any[];
  brandColor: string;
}

export default function RivalriesWidget({ rivalries, brandColor }: Props) {
  const [selectedFeud, setSelectedFeud] = useState<any | null>(null);

  if (!rivalries || rivalries.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.sectionHeader}>
          <Flame size={16} color="#E50914" />
          <Text style={styles.sectionTitle}>RIVALIDADES ACTIVAS</Text>
        </View>

        <View style={styles.emptyCard}>
          <Swords
            size={28}
            color={baseColors.textMuted}
            style={{ marginBottom: 6 }}
          />
          <Text style={styles.emptyText}>
            NO HAY FEUDOS ACTIVOS EN ESTE MOMENTO
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Título de Sección HUD */}
      <View style={styles.sectionHeader}>
        <Flame size={16} color="#E50914" />
        <Text style={styles.sectionTitle}>RIVALIDADES DESTACADAS</Text>
      </View>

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
              .join(" & ") || "LADO A";

          const nameB =
            feud.sideB
              ?.map((p: any) => p.roster?.wrestlers?.name)
              .filter(Boolean)
              .join(" & ") || "LADO B";

          const imageA = feud.sideA?.[0]?.roster?.wrestlers?.image_url;
          const imageB = feud.sideB?.[0]?.roster?.wrestlers?.image_url;

          return (
            <TouchableOpacity
              key={feud.id}
              style={[styles.card, { borderColor: `${brandColor}50` }]}
              activeOpacity={0.82}
              onPress={() =>
                setSelectedFeud({ ...feud, nameA, nameB, imageA, imageB })
              }
            >
              {/* Nivel de Heat / Intensidad */}
              <View style={styles.heatBadgeBox}>
                <View style={styles.heatTag}>
                  <Flame size={12} color="#E50914" fill="#E50914" />
                  <Text style={styles.heatBadgeText}>
                    NIVEL {feud.level || 1}
                  </Text>
                </View>

                <View style={styles.weeksTag}>
                  <Clock size={10} color={baseColors.textMuted} />
                  <Text style={styles.weeksText}>
                    {feud.weeksActive || 0} SEM.
                  </Text>
                </View>
              </View>

              {/* Enfrentamiento Visual */}
              <View style={styles.versusRow}>
                {/* Lado A */}
                <View style={styles.wrestlerCol}>
                  <View style={styles.avatarFrame}>
                    {imageA ? (
                      <Image
                        source={{ uri: imageA }}
                        style={styles.avatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.avatarPlaceholder}>
                        <User size={20} color={baseColors.textMuted} />
                      </View>
                    )}
                  </View>
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {nameA.toUpperCase()}
                  </Text>
                </View>

                {/* Badge VS */}
                <View style={styles.vsBadgeBox}>
                  <Text style={styles.vsBadge}>VS</Text>
                </View>

                {/* Lado B */}
                <View style={styles.wrestlerCol}>
                  <View style={styles.avatarFrame}>
                    {imageB ? (
                      <Image
                        source={{ uri: imageB }}
                        style={styles.avatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.avatarPlaceholder}>
                        <User size={20} color={baseColors.textMuted} />
                      </View>
                    )}
                  </View>
                  <Text style={styles.wrestlerName} numberOfLines={1}>
                    {nameB.toUpperCase()}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 📜 CUSTOM BOTTOM SHEET: DETALLE DE RIVALIDAD */}
      <CustomBottomSheet
        visible={!!selectedFeud}
        onClose={() => setSelectedFeud(null)}
      >
        {selectedFeud && (
          <View style={styles.modalContent}>
            {/* Header del Modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Flame size={18} color="#E50914" fill="#E50914" />
                <Text style={styles.modalTitle}>DETALLE DE RIVALIDAD</Text>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedFeud(null)}
                activeOpacity={0.8}
              >
                <X size={18} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Enfrentamiento Hero en el Modal */}
            <View style={styles.modalMatchupRow}>
              {/* Lado A */}
              <View style={styles.modalWrestlerCol}>
                <View style={styles.modalAvatarFrame}>
                  {selectedFeud.imageA ? (
                    <Image
                      source={{ uri: selectedFeud.imageA }}
                      style={styles.modalAvatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <User size={32} color={baseColors.textMuted} />
                  )}
                </View>
                <Text style={styles.modalWrestlerName} numberOfLines={1}>
                  {selectedFeud.nameA.toUpperCase()}
                </Text>
              </View>

              {/* VS */}
              <View style={styles.modalVsBadge}>
                <Swords size={18} color="#E50914" />
              </View>

              {/* Lado B */}
              <View style={styles.modalWrestlerCol}>
                <View style={styles.modalAvatarFrame}>
                  {selectedFeud.imageB ? (
                    <Image
                      source={{ uri: selectedFeud.imageB }}
                      style={styles.modalAvatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <User size={32} color={baseColors.textMuted} />
                  )}
                </View>
                <Text style={styles.modalWrestlerName} numberOfLines={1}>
                  {selectedFeud.nameB.toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Cajas de Estadísticas del Feudo */}
            <View style={styles.modalStatsGrid}>
              <View style={styles.modalStatBox}>
                <Flame size={16} color="#E50914" />
                <Text style={styles.modalStatValue}>
                  NIVEL {selectedFeud.level}
                </Text>
                <Text style={styles.modalStatLabel}>INTENSIDAD</Text>
              </View>

              <View style={styles.modalStatBox}>
                <Clock size={16} color="#007AFF" />
                <Text style={styles.modalStatValue}>
                  {selectedFeud.weeksActive} SEM.
                </Text>
                <Text style={styles.modalStatLabel}>DURACIÓN</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.btnCloseModal}
              onPress={() => setSelectedFeud(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.btnCloseText}>CERRAR DETALLES</Text>
            </TouchableOpacity>
          </View>
        )}
      </CustomBottomSheet>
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
  scrollList: {
    gap: 12,
  },

  /* TARJETA DE RIVALIDAD */
  card: {
    width: 250,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    shadowColor: "#E50914",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  heatBadgeBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm + 2,
  },
  heatTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(229, 9, 20, 0.18)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.5)",
  },
  heatBadgeText: {
    color: "#E50914",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  weeksTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  weeksText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.8,
  },
  versusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wrestlerCol: {
    alignItems: "center",
    flex: 1,
  },
  avatarFrame: {
    width: 58,
    height: 72,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.15)",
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
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 6,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  vsBadgeBox: {
    paddingHorizontal: 4,
  },
  vsBadge: {
    color: "rgba(255, 255, 255, 0.35)",
    fontWeight: typography.weights.heavy,
    fontSize: 12,
    letterSpacing: 1.5,
  },
  emptyCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
    borderRadius: 16,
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
  },

  /* BOTTOM SHEET MODAL */
  modalContent: {
    paddingBottom: spacing.xs,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1.5,
    borderBottomColor: "rgba(255, 255, 255, 0.12)",
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  modalTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalMatchupRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.md,
    gap: spacing.md,
  },
  modalWrestlerCol: {
    alignItems: "center",
    flex: 1,
  },
  modalAvatarFrame: {
    width: 72,
    height: 92,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E50914",
    overflow: "hidden",
    marginBottom: spacing.xs,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E50914",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  modalAvatarImg: {
    width: "100%",
    height: "100%",
  },
  modalWrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 0.8,
  },
  modalVsBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(229, 9, 20, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalStatsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginVertical: spacing.md,
    gap: spacing.xs,
  },
  modalStatBox: {
    alignItems: "center",
    flex: 1,
    gap: 2,
  },
  modalStatValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  modalStatLabel: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  btnCloseModal: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 48,
    borderRadius: 10,
    marginTop: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  btnCloseText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.5,
  },
});
