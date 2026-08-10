import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import {
  Play,
  Tv,
  Star,
  Trophy,
  ChevronRight,
  User,
  Check,
} from "lucide-react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface Props {
  brandColor: string;
  currentWeek: number;
  previousShowData: any;
  onPressPrepareShow: () => void;
}

// Subcomponente de Participantes (Cromos Ultimate Team sin contenedores estorbosos)
function SegmentParticipantsView({ participants }: { participants: any[] }) {
  if (!participants || participants.length === 0) {
    return (
      <Text style={styles.noParticipants}>SIN PARTICIPANTES ASIGNADOS</Text>
    );
  }

  const team1 = participants.filter(
    (p) => p.team_number === 1 || !p.team_number,
  );
  const team2 = participants.filter((p) => p.team_number === 2);

  const renderWrestlerCard = (p: any) => {
    const wrestler = p.save_roster?.wrestlers;
    const name = wrestler?.name || "LUCHADOR";
    const imageUrl = wrestler?.image_url;
    const isWinner = p.is_winner;

    return (
      <View
        key={p.wrestler_id || name}
        style={[styles.ultimateCard, isWinner && styles.ultimateCardWinner]}
      >
        {/* Render/Foto del Luchador */}
        <View style={styles.cardImageWrapper}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.cardWrestlerImg}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.cardPlaceholder}>
              <User size={28} color={baseColors.textMuted} />
            </View>
          )}

          {/* Gradient Overlay sutil */}
          <View style={styles.cardGradientOverlay} />

          {/* Badge de Ganador en Verde Neón */}
          {isWinner && (
            <View style={styles.winnerBadge}>
              <Check size={10} color="#FFF" strokeWidth={3} />
            </View>
          )}
        </View>

        {/* Nombre en la Base */}
        <View
          style={[
            styles.cardNameFooter,
            isWinner && styles.cardNameFooterWinner,
          ]}
        >
          <Text
            style={[
              styles.cardWrestlerName,
              isWinner && styles.cardWrestlerNameWinner,
            ]}
            numberOfLines={1}
          >
            {name.toUpperCase()}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.participantsContainer}>
      <View style={styles.teamRow}>{team1.map(renderWrestlerCard)}</View>

      {team2.length > 0 && (
        <View style={styles.vsBadgeContainer}>
          <Text style={styles.vsBadge}>VS</Text>
        </View>
      )}

      {team2.length > 0 && (
        <View style={styles.teamRow}>{team2.map(renderWrestlerCard)}</View>
      )}
    </View>
  );
}

export default function LastShowSummary({
  brandColor,
  currentWeek,
  previousShowData,
  onPressPrepareShow,
}: Props) {
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <View style={styles.container}>
      {/* 🚀 BANNER HERO: PRÓXIMO SHOW */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>PRÓXIMO EVENTO</Text>
          <View
            style={[
              styles.weekBadge,
              {
                backgroundColor: `${brandColor}25`,
                borderColor: `${brandColor}80`,
              },
            ]}
          >
            <Text style={[styles.weekBadgeText, { color: brandColor }]}>
              SEMANA {currentWeek}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            { backgroundColor: brandColor },
            {
              shadowColor: brandColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.5,
              shadowRadius: 8,
              elevation: 6,
            },
          ]}
          activeOpacity={0.82}
          onPress={onPressPrepareShow}
        >
          <View style={styles.btnInner}>
            <Play size={18} color="#FFF" fill="#FFF" />
            <Text style={styles.primaryButtonText}>
              PREPARAR SHOW / SIMULAR
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 📊 RESUMEN DEL SHOW ANTERIOR */}
      <Text style={styles.sectionTitle}>SHOW DE LA SEMANA PASADA</Text>

      {!previousShowData ? (
        <View style={styles.emptyCard}>
          <Tv
            size={28}
            color={baseColors.textMuted}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyText}>
            AÚN NO HAY SHOWS REGISTRADOS EN ESTA PARTIDA
          </Text>
        </View>
      ) : (
        <View style={styles.summaryCard}>
          {/* Encabezado del Show */}
          <View style={styles.summaryHeader}>
            <View>
              <Text style={styles.showWeekText}>
                SEMANA {previousShowData.week}
              </Text>
              <Text style={styles.segmentsCount}>
                {previousShowData.totalSegments} SEGMENTOS REALIZADOS
              </Text>
            </View>

            <View style={styles.ratingBox}>
              <View style={styles.ratingStarsRow}>
                <Star size={16} color="#FFD700" fill="#FFD700" />
                <Text style={styles.ratingStars}>
                  {previousShowData.avgRating}
                </Text>
              </View>
              <Text style={styles.ratingSub}>PROMEDIO</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* 🔔 OPENER (Integrado directamente sin caja pesada) */}
          {previousShowData.opener && (
            <View style={styles.matchBlockClean}>
              <View style={styles.matchHeaderRow}>
                <Text style={styles.tagOpener}>OPENER</Text>
                <Text style={styles.matchTypeTitle}>
                  {previousShowData.opener.type?.toUpperCase()}
                </Text>
                <View style={styles.starRow}>
                  <Star size={13} color="#FFD700" fill="#FFD700" />
                  <Text style={styles.matchStars}>
                    {previousShowData.opener.rating || "N/A"}
                  </Text>
                </View>
              </View>

              <SegmentParticipantsView
                participants={
                  previousShowData.opener.segment_participants || []
                }
              />
            </View>
          )}

          {previousShowData.opener && previousShowData.mainEvent && (
            <View style={styles.matchDivider} />
          )}

          {/* 🔥 MAIN EVENT (Integrado directamente) */}
          {previousShowData.mainEvent && (
            <View style={styles.matchBlockClean}>
              <View style={styles.matchHeaderRow}>
                <Text style={styles.tagMainEvent}>MAIN EVENT</Text>
                <Text style={styles.matchTypeTitle}>
                  {previousShowData.mainEvent.type?.toUpperCase()}
                </Text>
                <View style={styles.starRow}>
                  <Star size={13} color="#FFD700" fill="#FFD700" />
                  <Text style={styles.matchStars}>
                    {previousShowData.mainEvent.rating || "N/A"}
                  </Text>
                </View>
              </View>

              <SegmentParticipantsView
                participants={
                  previousShowData.mainEvent.segment_participants || []
                }
              />
            </View>
          )}

          {/* Botón CTA para ver Cartelera Completa */}
          <TouchableOpacity
            style={styles.btnResults}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnResultsText}>
              VER CARTELERA COMPLETA ({previousShowData.totalSegments} LUCHAS)
            </Text>
            <ChevronRight size={16} color="#10B981" />
          </TouchableOpacity>
        </View>
      )}

      {/* 📜 CUSTOM BOTTOM SHEET CON LA CARTELERA COMPLETA */}
      <CustomBottomSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      >
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>
            CARTELERA COMPLETA • SEMANA {previousShowData?.week}
          </Text>
          <Text style={styles.modalSubTitle}>
            PROMEDIO DEL SHOW: ⭐ {previousShowData?.avgRating}
          </Text>
        </View>

        <ScrollView
          style={{ maxHeight: 420 }}
          showsVerticalScrollIndicator={false}
        >
          {previousShowData?.segments?.map((seg: any, idx: number) => (
            <View key={seg.id || idx} style={styles.modalSegmentCard}>
              <View style={styles.modalSegmentTop}>
                <Text style={styles.segmentOrder}>#{seg.segment_order}</Text>
                <Text style={styles.segmentType}>
                  {seg.type?.toUpperCase()}
                </Text>
                <View style={styles.starRow}>
                  <Star size={14} color="#FFD700" fill="#FFD700" />
                  <Text style={styles.segmentRating}>
                    {seg.rating || "N/A"}
                  </Text>
                </View>
              </View>

              <SegmentParticipantsView
                participants={seg.segment_participants || []}
              />
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={styles.btnCloseModal}
          onPress={() => setModalVisible(false)}
          activeOpacity={0.8}
        >
          <Text style={styles.btnCloseText}>CERRAR CARTELERA</Text>
        </TouchableOpacity>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginBottom: spacing.sm + 2,
    marginTop: spacing.md,
  },

  /* BANNER HERO: PRÓXIMO SHOW */
  heroCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginBottom: spacing.sm,
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  heroTitle: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  weekBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  weekBadgeText: {
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  primaryButton: {
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.8,
  },

  /* TARJETA RESUMEN SHOW ANTERIOR */
  summaryCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  showWeekText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  segmentsCount: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    marginTop: 2,
  },
  ratingBox: {
    alignItems: "flex-end",
  },
  ratingStarsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  ratingStars: {
    color: "#FFD700",
    fontSize: typography.sizes.md + 2,
    fontWeight: typography.weights.heavy,
  },
  ratingSub: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: spacing.md,
  },

  /* LUCHAS EN LÍNEA LIMPIA (SIN CAJAS INTERNAS PESADAS) */
  matchBlockClean: {
    paddingVertical: 4,
  },
  matchHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  matchDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    marginVertical: spacing.md,
  },
  starRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tagOpener: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  tagMainEvent: {
    color: DEFAULT_BRAND_COLOR,
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  matchStars: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: typography.weights.heavy,
  },
  matchTypeTitle: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
  },

  /* CROMOS TIPO ULTIMATE TEAM DE LUCHADORES (MÁS GRANDES Y LIMPIOS) */
  participantsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  vsBadgeContainer: {
    paddingHorizontal: 4,
  },
  vsBadge: {
    color: "rgba(255, 255, 255, 0.35)",
    fontWeight: typography.weights.heavy,
    fontSize: 13,
    letterSpacing: 1.5,
  },
  ultimateCard: {
    width: 84, // 👈 Cromo más grande
    height: 112, // 👈 Cromo más alto
    backgroundColor: "rgba(20, 20, 26, 0.9)",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.15)",
    overflow: "hidden",
    justifyContent: "space-between",
  },
  ultimateCardWinner: {
    borderColor: "#10B981", // 👈 Borde Verde Neón para el Ganador
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 8,
    elevation: 8,
  },
  cardImageWrapper: {
    flex: 1,
    width: "100%",
    position: "relative",
  },
  cardWrestlerImg: {
    width: "100%",
    height: "100%",
  },
  cardPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  cardGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8, 8, 12, 0.2)",
  },
  winnerBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "#10B981", // 👈 Check Verde Neón para Ganador
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  cardNameFooter: {
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  cardNameFooterWinner: {
    backgroundColor: "rgba(16, 185, 129, 0.25)",
    borderTopColor: "#10B981",
  },
  cardWrestlerName: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  cardWrestlerNameWinner: {
    color: "#10B981",
  },
  noParticipants: {
    color: baseColors.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: typography.weights.heavy,
  },

  btnResults: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: spacing.md + 4,
    gap: 4,
  },
  btnResultsText: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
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
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
    textAlign: "center",
  },

  /* MODAL CARTELERA COMPLETA */
  modalHeader: {
    marginBottom: spacing.md,
    alignItems: "center",
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    textAlign: "center",
  },
  modalSubTitle: {
    color: "#FFD700",
    fontSize: 11,
    marginTop: 3,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  modalSegmentCard: {
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  modalSegmentTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs + 2,
  },
  segmentOrder: {
    color: DEFAULT_BRAND_COLOR,
    fontWeight: typography.weights.heavy,
    fontSize: 12,
  },
  segmentType: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    flex: 1,
    marginLeft: 8,
  },
  segmentRating: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: typography.weights.heavy,
  },
  btnCloseModal: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 48,
    borderRadius: 10,
    marginTop: spacing.md,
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
