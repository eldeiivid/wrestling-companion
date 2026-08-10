import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ImageBackground,
  Image,
} from "react-native";
import {
  Zap,
  Star,
  Users,
  Play,
  ArrowUp,
  ArrowDown,
  Edit3,
  Trash2,
  Shield,
  Trophy,
  Flame,
} from "lucide-react-native";
import { BookingSegment } from "../../services/bookingService";
import SegmentPreviewModal from "./SegmentPreviewModal";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface BookingCartProps {
  segments: BookingSegment[];
  season: number;
  currentWeek: number;
  avgRating: string;
  enableFinances: boolean;
  currentBudget: number;
  rivalries?: any[];
  viewMode?: "LIST" | "GRID";
  brandColor?: string;
  onOpenAddModal: () => void;
  onStartSimulation: () => void;
  onDeleteSegment: (segmentId: string) => void;
  onEditSegment: (segment: BookingSegment) => void;
  onMoveSegment: (index: number, direction: "UP" | "DOWN") => void;
}

export default function BookingCart({
  segments,
  season,
  currentWeek,
  avgRating,
  enableFinances,
  currentBudget,
  rivalries = [],
  viewMode = "LIST",
  brandColor = DEFAULT_BRAND_COLOR,
  onOpenAddModal,
  onStartSimulation,
  onDeleteSegment,
  onEditSegment,
  onMoveSegment,
}: BookingCartProps) {
  const [previewSegment, setPreviewSegment] = useState<BookingSegment | null>(
    null,
  );

  const matchCount = segments.filter((s) => s.type === "MATCH").length;
  const promoCount = segments.filter((s) => s.type === "PROMO").length;

  const MAX_MATCHES = 5;
  const MAX_PROMOS = 4;
  const MAX_TOTAL = 9;

  const isShowFull =
    (matchCount >= MAX_MATCHES && promoCount >= MAX_PROMOS) ||
    segments.length >= MAX_TOTAL;

  const totalShowCost = segments.reduce((acc, seg) => {
    let segCost = 0;
    if (seg.type === "MATCH") {
      segCost += Number(seg.match_details?.stipulations?.cost || 0);
      if (seg.match_details?.has_interference) segCost += 2000;
    } else {
      segCost += Number(seg.promo_details?.promo_types?.cost || 0);
    }
    return acc + segCost;
  }, 0);

  const remainingBudget = currentBudget - totalShowCost;

  const handlePressAdd = () => {
    if (matchCount >= MAX_MATCHES && promoCount >= MAX_PROMOS) {
      Alert.alert(
        "CARTELERA LLENA",
        "HAS ALCANZADO EL LÍMITE MÁXIMO PERMITIDO PARA ESTE SHOW.",
      );
      return;
    }
    onOpenAddModal();
  };

  const handleVerifyAndSimulate = () => {
    if (segments.length === 0) {
      Alert.alert("CARTELERA VACÍA", "AGREGA AL MENOS UNA LUCHA O PROMO.");
      return;
    }

    const opener = segments[0];
    const mainEvent = segments[segments.length - 1];

    if (opener.type !== "MATCH") {
      Alert.alert(
        "OPENER INVÁLIDO",
        "EL SHOW DEBE ABRIR OBLIGATORIAMENTE CON UNA LUCHA.",
      );
      return;
    }

    if (mainEvent.type !== "MATCH") {
      Alert.alert(
        "MAIN EVENT INVÁLIDO",
        "EL SHOW DEBE CERRAR OBLIGATORIAMENTE CON UNA LUCHA.",
      );
      return;
    }

    onStartSimulation();
  };

  const getWrestlerInfo = (p: any) => {
    const rawRoster = p.roster;
    const rosterItem = Array.isArray(rawRoster) ? rawRoster[0] : rawRoster;
    const rawWrestler = rosterItem?.wrestlers || p.wrestlers || rosterItem;
    const wrestlerData = Array.isArray(rawWrestler)
      ? rawWrestler[0]
      : rawWrestler;

    return {
      name: (wrestlerData?.name || "LUCHADOR").toUpperCase(),
      image: wrestlerData?.image_url,
    };
  };

  return (
    <View style={styles.container}>
      {/* Cabecera Mejorada */}
      <View style={[styles.headerBox, { borderColor: `${brandColor}80` }]}>
        <View style={styles.titleRowHeader}>
          <Zap size={20} color={brandColor} />
          <Text style={styles.showTitle}>CARTELERA SEMANAL</Text>
        </View>
        <Text style={styles.showSubtitle}>
          TEMPORADA {season} • SEMANA {currentWeek} DE 50
        </Text>

        <View style={styles.badgesRowHeader}>
          <View style={styles.ratingBadge}>
            <Star size={14} color="#FFD700" fill="#FFD700" />
            <Text style={styles.ratingBadgeText}>
              RATING: {avgRating} / 5.0
            </Text>
          </View>

          <View style={styles.countersRow}>
            <Text
              style={[
                styles.counterBadge,
                matchCount >= MAX_MATCHES && styles.counterBadgeMax,
              ]}
            >
              LUCHAS: {matchCount}/{MAX_MATCHES}
            </Text>
            <Text
              style={[
                styles.counterBadge,
                promoCount >= MAX_PROMOS && styles.counterBadgeMax,
              ]}
            >
              PROMOS: {promoCount}/{MAX_PROMOS}
            </Text>
          </View>
        </View>

        {enableFinances && (
          <View style={styles.financeHeaderCard}>
            <View style={styles.financeItem}>
              <Text style={styles.financeLabel}>COSTO DEL SHOW:</Text>
              <Text style={styles.financeValueCost}>
                ${totalShowCost.toLocaleString()}
              </Text>
            </View>
            <View style={styles.financeDivider} />
            <View style={styles.financeItem}>
              <Text style={styles.financeLabel}>PRESUPUESTO RESTANTE:</Text>
              <Text
                style={[
                  styles.financeValueBudget,
                  remainingBudget < 0 && styles.textRed,
                ]}
              >
                ${remainingBudget.toLocaleString()}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Lista / Grid de Segmentos */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        <Text style={styles.sectionTitle}>
          SEGMENTOS PROGRAMADOS ({segments.length}/{MAX_TOTAL})
        </Text>

        {segments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Users
              size={36}
              color={baseColors.textMuted}
              style={{ marginBottom: 10 }}
            />
            <Text style={styles.emptyTitle}>CARTELERA VACÍA</Text>
            <Text style={styles.emptyText}>
              AÚN NO HAS AGREGADO LUCHAS O PROMOS PARA ESTA SEMANA.
            </Text>
          </View>
        ) : (
          <View
            style={
              viewMode === "GRID" ? styles.gridContainer : styles.listContainer
            }
          >
            {segments.map((seg, idx) => {
              const isMatch = seg.type === "MATCH";
              const isTitleMatch = seg.match_details?.is_title_match;
              const rivalryId = seg.rivalry_id;
              const matchedRivalry = rivalries.find((r) => r.id === rivalryId);

              const stipImageUrl = isMatch
                ? (seg.match_details?.stipulations as any)?.image_url
                : null;

              let badgeBg = isMatch ? styles.matchBadge : styles.promoBadge;

              if (isTitleMatch) {
                badgeBg = styles.titleBadge;
              } else if (matchedRivalry) {
                badgeBg = styles.rivalryBadge;
              }

              const renderCardContent = () => (
                <>
                  {/* Header de la Card */}
                  <View style={styles.segmentHeader}>
                    <Text style={styles.segmentOrder}>#{idx + 1}</Text>
                    <Text style={[styles.typeBadge, badgeBg]}>
                      {isMatch ? "MATCH" : "PROMO"}
                    </Text>

                    {/* Insignia Exclusiva de Lucha Titular */}
                    {isTitleMatch && (
                      <View style={styles.exclusiveTitleTag}>
                        <Trophy size={12} color="#FFD700" />
                        <Text style={styles.exclusiveTitleText}>TÍTULO</Text>
                      </View>
                    )}

                    {/* Insignia Exclusiva de Rivalidad */}
                    {matchedRivalry && (
                      <View style={styles.exclusiveRivalryTag}>
                        <Flame size={12} color="#FF6B00" fill="#FF6B00" />
                        <Text style={styles.exclusiveRivalryText}>
                          NIVEL {matchedRivalry.level}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Detalles de Formato y Estipulación */}
                  {isMatch ? (
                    <Text style={styles.segmentDetailText}>
                      {seg.match_details?.match_format_id?.toUpperCase()} •{" "}
                      {seg.match_details?.stipulation_id?.toUpperCase()}
                    </Text>
                  ) : (
                    <Text style={styles.segmentDetailText}>
                      TIPO:{" "}
                      {seg.promo_details?.promo_types?.name?.toUpperCase() ||
                        seg.promo_details?.promo_type_id?.toUpperCase()}
                    </Text>
                  )}

                  {/* Avatares y Lista de Participantes */}
                  <View style={styles.participantsContainer}>
                    {seg.participants?.map((p, pIdx) => {
                      const info = getWrestlerInfo(p);
                      return (
                        <View
                          key={`part-${p.id || pIdx}`}
                          style={styles.wrestlerAvatarRow}
                        >
                          <View style={styles.avatarFrameSmall}>
                            {info.image ? (
                              <Image
                                source={{ uri: info.image }}
                                style={styles.avatarImgSmall}
                                resizeMode="cover"
                              />
                            ) : (
                              <Users size={14} color={baseColors.textMuted} />
                            )}
                          </View>
                          <Text
                            style={styles.participantName}
                            numberOfLines={1}
                          >
                            {info.name}{" "}
                            <Text style={styles.bandoText}>
                              (BANDO {p.team_number})
                            </Text>
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Barra de Acciones Inferior */}
                  <View style={styles.cardActionsFooter}>
                    <View style={styles.reorderGroup}>
                      {idx > 0 && (
                        <TouchableOpacity
                          style={styles.btnReorder}
                          onPress={() => onMoveSegment(idx, "UP")}
                          activeOpacity={0.8}
                        >
                          <ArrowUp size={14} color="#FFF" />
                        </TouchableOpacity>
                      )}
                      {idx < segments.length - 1 && (
                        <TouchableOpacity
                          style={styles.btnReorder}
                          onPress={() => onMoveSegment(idx, "DOWN")}
                          activeOpacity={0.8}
                        >
                          <ArrowDown size={14} color="#FFF" />
                        </TouchableOpacity>
                      )}
                    </View>

                    <View style={styles.actionButtonsRight}>
                      <TouchableOpacity
                        style={styles.btnCardEdit}
                        onPress={() => onEditSegment(seg)}
                        activeOpacity={0.8}
                      >
                        <Edit3 size={14} color="#FFF" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.btnCardDelete}
                        onPress={() => onDeleteSegment(seg.id)}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={14} color="#E50914" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              );

              return (
                <TouchableOpacity
                  key={seg.id}
                  style={[
                    styles.segmentCard,
                    viewMode === "GRID" && styles.gridCard,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => setPreviewSegment(seg)}
                >
                  {stipImageUrl ? (
                    <View style={styles.cardBgContainer}>
                      <ImageBackground
                        source={{ uri: stipImageUrl }}
                        style={StyleSheet.absoluteFillObject}
                        imageStyle={{
                          borderRadius: 14,
                          opacity: 0.22,
                          width: "100%",
                          height: "100%",
                          resizeMode: "cover",
                        }}
                      />
                      <View style={styles.cardContentInner}>
                        {renderCardContent()}
                      </View>
                    </View>
                  ) : (
                    <View style={styles.cardPlainWrapper}>
                      {renderCardContent()}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Botones Flotantes Inferiores */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.btnAddSegment, isShowFull && styles.btnDisabled]}
          onPress={handlePressAdd}
          disabled={isShowFull}
          activeOpacity={0.82}
        >
          <Text style={styles.btnAddSegmentText}>
            {matchCount >= MAX_MATCHES && promoCount >= MAX_PROMOS
              ? "SHOW LLENO"
              : "+ AGREGAR SEGMENTO"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.btnSimulate,
            { backgroundColor: brandColor },
            segments.length === 0 && styles.btnDisabled,
          ]}
          onPress={handleVerifyAndSimulate}
          disabled={segments.length === 0}
          activeOpacity={0.82}
        >
          <Play size={16} color="#FFF" fill="#FFF" />
          <Text style={styles.btnSimulateText}>SIMULAR SHOW</Text>
        </TouchableOpacity>
      </View>

      <SegmentPreviewModal
        visible={previewSegment !== null}
        segment={previewSegment}
        onClose={() => setPreviewSegment(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBox: {
    backgroundColor: "rgba(16, 16, 22, 0.88)",
    padding: spacing.md,
    borderRadius: 18,
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  titleRowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  showTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  showSubtitle: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    marginTop: 2,
  },
  badgesRowHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
    gap: 6,
  },
  ratingBadgeText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  countersRow: {
    flexDirection: "row",
    gap: 6,
  },
  counterBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    color: baseColors.textMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    letterSpacing: 0.8,
  },
  counterBadgeMax: {
    backgroundColor: "rgba(229, 9, 20, 0.2)",
    color: "#E50914",
    borderColor: "rgba(229, 9, 20, 0.4)",
  },
  financeHeaderCard: {
    width: "100%",
    backgroundColor: "rgba(10, 10, 14, 0.9)",
    marginTop: spacing.sm + 2,
    padding: spacing.sm,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  financeItem: {
    alignItems: "center",
  },
  financeLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  financeValueCost: {
    color: "#FFD700",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  financeValueBudget: {
    color: "#10B981",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  textRed: {
    color: "#E50914",
  },
  financeDivider: {
    width: 1,
    height: "80%",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  emptyBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.xl,
    borderRadius: 18,
    alignItems: "center",
    marginTop: spacing.xs,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 2,
    marginBottom: 6,
    letterSpacing: 1.2,
  },
  emptyText: {
    color: baseColors.textMuted,
    textAlign: "center",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  listContainer: {
    flexDirection: "column",
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  segmentCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    marginBottom: spacing.sm + 2,
    borderLeftWidth: 4,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  gridCard: {
    width: "48%",
    marginBottom: spacing.sm + 2,
  },
  cardBgContainer: {
    position: "relative",
    width: "100%",
  },
  cardContentInner: {
    padding: spacing.md,
    width: "100%",
    zIndex: 1,
  },
  cardPlainWrapper: {
    padding: spacing.md,
    width: "100%",
  },

  borderNormal: {
    borderLeftColor: "#E50914",
  },
  borderTitle: {
    borderLeftColor: "#FFD700",
    backgroundColor: "rgba(26, 24, 16, 0.9)",
  },
  borderRivalry: {
    borderLeftColor: "#FF6B00",
    backgroundColor: "rgba(26, 20, 16, 0.9)",
  },

  segmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  segmentOrder: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 2,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  matchBadge: {
    backgroundColor: "#E50914",
    color: "#FFFFFF",
  },
  promoBadge: {
    backgroundColor: "#007AFF",
    color: "#FFFFFF",
  },
  titleBadge: {
    backgroundColor: "#FFD700",
    color: "#000000",
  },
  rivalryBadge: {
    backgroundColor: "#FF6B00",
    color: "#FFFFFF",
  },

  exclusiveTitleTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.4)",
    gap: 4,
  },
  exclusiveTitleText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  exclusiveRivalryTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 107, 0, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.4)",
    gap: 4,
  },
  exclusiveRivalryText: {
    color: "#FF6B00",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  segmentDetailText: {
    color: baseColors.textMuted,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  participantsContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  wrestlerAvatarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 3,
    gap: 8,
  },
  avatarFrameSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImgSmall: {
    width: "100%",
    height: "100%",
  },
  participantName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  bandoText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
  },

  cardActionsFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.xs + 2,
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  reorderGroup: {
    flexDirection: "row",
    gap: 6,
  },
  btnReorder: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionButtonsRight: {
    flexDirection: "row",
    gap: 8,
  },
  btnCardEdit: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  btnCardDelete: {
    backgroundColor: "rgba(229, 9, 20, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(18, 18, 18, 0.95)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    gap: spacing.xs,
  },
  btnAddSegment: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 52,
    borderRadius: 12,
    flex: 0.48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnAddSegmentText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
  btnSimulate: {
    height: 52,
    borderRadius: 12,
    flex: 0.48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnSimulateText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
});
