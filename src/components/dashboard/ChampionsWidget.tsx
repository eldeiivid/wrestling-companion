import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Trophy, Shield, Clock, User, Award, X } from "lucide-react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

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
        <View style={styles.sectionHeader}>
          <Trophy size={16} color="#FFD700" />
          <Text style={styles.sectionTitle}>CAMPEONES ACTUALES</Text>
        </View>

        <View style={styles.emptyCard}>
          <Trophy
            size={28}
            color={baseColors.textMuted}
            style={{ marginBottom: 6 }}
          />
          <Text style={styles.emptyText}>
            NO HAY CAMPEONES CORONADOS EN ESTA MARCA
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Trophy size={16} color="#FFD700" />
        <Text style={styles.sectionTitle}>CAMPEONES ACTUALES</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {champions.map((title) => {
          const holderName = title.holder?.wrestlers?.name || "VACANTE";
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
              style={styles.card}
              activeOpacity={0.82}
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
                <Text style={[styles.badgeCategory, { color: brandColor }]}>
                  {(title.type || "TÍTULO").toUpperCase()}
                </Text>
                <Text style={styles.reignBadge}>
                  {reignNumber === 1
                    ? "1ER REINADO"
                    : `${reignNumber}° REINADO`}
                </Text>
              </View>

              <Text style={styles.titleName} numberOfLines={1}>
                {title.name.toUpperCase()}
              </Text>

              <View style={styles.championInfoRow}>
                <View style={styles.avatarFrame}>
                  {holderImage ? (
                    <Image
                      source={{ uri: holderImage }}
                      style={styles.championAvatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <User size={18} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.holderName} numberOfLines={1}>
                    {fullHolderName.toUpperCase()}
                  </Text>
                  <View style={styles.statsSubRow}>
                    <Clock size={10} color={baseColors.textMuted} />
                    <Text style={styles.statsSubtext}>{weeksReign} SEM.</Text>
                    <Text style={styles.dotSeparator}>•</Text>
                    <Shield size={10} color={baseColors.textMuted} />
                    <Text style={styles.statsSubtext}>
                      {title.current_defenses || 0} DEF.
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 📜 CUSTOM BOTTOM SHEET CON EL HISTORIAL Y DESGLOSE DEL REINADO */}
      <CustomBottomSheet
        visible={!!selectedChampion}
        onClose={() => setSelectedChampion(null)}
      >
        {selectedChampion && (
          <View style={styles.modalContent}>
            {/* Header del Modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleBox}>
                <Text style={[styles.modalCategory, { color: brandColor }]}>
                  {(selectedChampion.type || "CINTURÓN").toUpperCase()}
                </Text>

                <Text style={styles.modalTitleName}>
                  {selectedChampion.name.toUpperCase()}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedChampion(null)}
                activeOpacity={0.8}
              >
                <X size={18} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Avatar Grande del Campeón */}
            <View style={styles.modalAvatarBox}>
              <View style={styles.modalAvatarFrame}>
                {selectedChampion.holder?.wrestlers?.image_url ? (
                  <Image
                    source={{
                      uri: selectedChampion.holder.wrestlers.image_url,
                    }}
                    style={styles.modalAvatar}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.modalAvatarPlaceholder}>
                    <User size={32} color={baseColors.textMuted} />
                  </View>
                )}
              </View>

              <Text style={styles.modalHolderName}>
                {selectedChampion.fullHolderName.toUpperCase()}
              </Text>
            </View>

            {/* Grid de Estadísticas de Reinado */}
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Award size={16} color="#FFD700" />
                <Text style={styles.statBoxValue}>
                  {selectedChampion.reignNumber === 1
                    ? "1ER"
                    : `${selectedChampion.reignNumber}°`}
                </Text>
                <Text style={styles.statBoxLabel}>REINADO</Text>
              </View>

              <View style={styles.statBox}>
                <Clock size={16} color="#007AFF" />
                <Text style={styles.statBoxValue}>
                  {selectedChampion.weeksReign} SEM.
                </Text>
                <Text style={styles.statBoxLabel}>DURACIÓN</Text>
              </View>

              <View style={styles.statBox}>
                <Shield size={16} color="#10B981" />
                <Text style={styles.statBoxValue}>
                  {selectedChampion.current_defenses || 0}
                </Text>
                <Text style={styles.statBoxLabel}>DEFENSAS</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.btnCloseModal}
              onPress={() => setSelectedChampion(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.btnCloseText}>CERRAR</Text>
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

  /* TARJETA DE CAMPEÓN */
  card: {
    width: 230,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.35)",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  badgeCategory: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  reignBadge: {
    color: "#FFD700",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  titleName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  championInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarFrame: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#FFD700",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  championAvatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  holderName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  statsSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  statsSubtext: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
  dotSeparator: {
    color: baseColors.textMuted,
    fontSize: 9,
    marginHorizontal: 2,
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
  modalTitleBox: {
    flex: 1,
  },
  modalCategory: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  modalTitleName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    marginTop: 2,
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
  modalAvatarBox: {
    alignItems: "center",
    marginVertical: spacing.md,
  },
  modalAvatarFrame: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "#FFD700",
    overflow: "hidden",
    marginBottom: spacing.xs + 2,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  modalAvatar: {
    width: "100%",
    height: "100%",
  },
  modalAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  modalHolderName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statsGrid: {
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
  statBox: {
    alignItems: "center",
    flex: 1,
    gap: 2,
  },
  statBoxValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  statBoxLabel: {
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
