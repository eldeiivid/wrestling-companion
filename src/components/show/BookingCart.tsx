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
import { BookingSegment } from "../../services/bookingService";
import SegmentPreviewModal from "./SegmentPreviewModal";

interface BookingCartProps {
  segments: BookingSegment[];
  season: number;
  currentWeek: number;
  avgRating: string;
  enableFinances: boolean;
  currentBudget: number;
  rivalries?: any[];
  viewMode?: "LIST" | "GRID";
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
        "Cartelera Llena 🚨",
        "Has alcanzado el límite máximo permitido para este show.",
      );
      return;
    }
    onOpenAddModal();
  };

  const handleVerifyAndSimulate = () => {
    if (segments.length === 0) {
      Alert.alert("Cartelera Vacía", "Agrega al menos una lucha o promo.");
      return;
    }

    const opener = segments[0];
    const mainEvent = segments[segments.length - 1];

    if (opener.type !== "MATCH") {
      Alert.alert(
        "Opener Inválido 🚨",
        "El show debe abrir obligatoriamente con una Lucha.",
      );
      return;
    }

    if (mainEvent.type !== "MATCH") {
      Alert.alert(
        "Main Event Inválido 🚨",
        "El show debe cerrar obligatoriamente con una Lucha.",
      );
      return;
    }

    onStartSimulation();
  };

  // Helper seguro para extraer nombre e imagen de un participante
  const getWrestlerInfo = (p: any) => {
    const rawRoster = p.roster;
    const rosterItem = Array.isArray(rawRoster) ? rawRoster[0] : rawRoster;
    const rawWrestler = rosterItem?.wrestlers || p.wrestlers || rosterItem;
    const wrestlerData = Array.isArray(rawWrestler)
      ? rawWrestler[0]
      : rawWrestler;

    return {
      name: wrestlerData?.name || "Luchador",
      image: wrestlerData?.image_url || "https://via.placeholder.com/100",
    };
  };

  return (
    <View style={styles.container}>
      {/* Cabecera Mejorada */}
      <View style={styles.headerBox}>
        <Text style={styles.showTitle}>⚡ Cartelera Semanal</Text>
        <Text style={styles.showSubtitle}>
          Temporada {season} • Semana {currentWeek} de 50
        </Text>

        <View style={styles.badgesRowHeader}>
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingBadgeText}>
              ⭐ Rating: {avgRating} / 5.0
            </Text>
          </View>

          <View style={styles.countersRow}>
            <Text
              style={[
                styles.counterBadge,
                matchCount >= MAX_MATCHES && styles.counterBadgeMax,
              ]}
            >
              🤼 {matchCount}/{MAX_MATCHES} Luchas
            </Text>
            <Text
              style={[
                styles.counterBadge,
                promoCount >= MAX_PROMOS && styles.counterBadgeMax,
              ]}
            >
              🎤 {promoCount}/{MAX_PROMOS} Promos
            </Text>
          </View>
        </View>

        {enableFinances && (
          <View style={styles.financeHeaderCard}>
            <View style={styles.financeItem}>
              <Text style={styles.financeLabel}>Costo del Show:</Text>
              <Text style={styles.financeValueCost}>
                ${totalShowCost.toLocaleString()}
              </Text>
            </View>
            <View style={styles.financeDivider} />
            <View style={styles.financeItem}>
              <Text style={styles.financeLabel}>Presupuesto Restante:</Text>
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
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <Text style={styles.sectionTitle}>
          Segmentos Programados ({segments.length}/{MAX_TOTAL})
        </Text>

        {segments.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>🤼‍♂️</Text>
            <Text style={styles.emptyTitle}>Cartelera Vacía</Text>
            <Text style={styles.emptyText}>
              Aún no has agregado luchas o promos para esta semana.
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

              // 🖼️ Extraer la URL de la imagen de estipulación desde Supabase
              const stipImageUrl = isMatch
                ? (seg.match_details?.stipulations as any)?.image_url
                : null;

              // 🎨 Estilos dinámicos según el tipo de segmento
              let cardBorderStyle = styles.borderNormal;
              let badgeBg = isMatch ? styles.matchBadge : styles.promoBadge;

              if (isTitleMatch) {
                cardBorderStyle = styles.borderTitle;
                badgeBg = styles.titleBadge;
              } else if (matchedRivalry) {
                cardBorderStyle = styles.borderRivalry;
                badgeBg = styles.rivalryBadge;
              }

              // Contenido interno de la tarjeta
              const renderCardContent = () => (
                <>
                  {/* Header de la Card */}
                  <View style={styles.segmentHeader}>
                    <Text style={styles.segmentOrder}>#{idx + 1}</Text>
                    <Text style={[styles.typeBadge, badgeBg]}>
                      {isMatch ? "🤼 MATCH" : "🎤 PROMO"}
                    </Text>

                    {/* 🏆 Insignia Exclusiva de Lucha Titular */}
                    {isTitleMatch && (
                      <View style={styles.exclusiveTitleTag}>
                        <Text style={styles.exclusiveTitleText}>🏆 TÍTULO</Text>
                      </View>
                    )}

                    {/* 🔥 Insignia Exclusiva de Rivalidad */}
                    {matchedRivalry && (
                      <View style={styles.exclusiveRivalryTag}>
                        <Text style={styles.exclusiveRivalryText}>
                          🔥 Nivel {matchedRivalry.level}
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

                  {/* 📸 Avatares y Lista de Participantes */}
                  <View style={styles.participantsContainer}>
                    {seg.participants?.map((p, pIdx) => {
                      const info = getWrestlerInfo(p);
                      return (
                        <View
                          key={`part-${p.id || pIdx}`}
                          style={styles.wrestlerAvatarRow}
                        >
                          <Image
                            source={{ uri: info.image }}
                            style={styles.avatarImgSmall}
                          />
                          <Text
                            style={styles.participantName}
                            numberOfLines={1}
                          >
                            {info.name}{" "}
                            <Text style={styles.bandoText}>
                              (Bando {p.team_number})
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
                        >
                          <Text style={styles.btnReorderText}>⬆️</Text>
                        </TouchableOpacity>
                      )}
                      {idx < segments.length - 1 && (
                        <TouchableOpacity
                          style={styles.btnReorder}
                          onPress={() => onMoveSegment(idx, "DOWN")}
                        >
                          <Text style={styles.btnReorderText}>⬇️</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <View style={styles.actionButtonsRight}>
                      <TouchableOpacity
                        style={styles.btnCardEdit}
                        onPress={() => onEditSegment(seg)}
                      >
                        <Text style={styles.btnCardEditText}>✏️</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.btnCardDelete}
                        onPress={() => onDeleteSegment(seg.id)}
                      >
                        <Text style={styles.btnCardDeleteText}>🗑️</Text>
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
                    cardBorderStyle,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => setPreviewSegment(seg)}
                >
                  {/* 🖼️ Aplicar fondo dinámico con la imagen de la estipulación de Supabase si existe */}
                  {stipImageUrl ? (
                    <ImageBackground
                      source={{ uri: stipImageUrl }}
                      style={styles.cardBgWrapper}
                      imageStyle={{
                        borderRadius: 12,
                        opacity: 0.2,
                        width: "100%",
                        objectFit: "cover",
                      }}
                    >
                      {renderCardContent()}
                    </ImageBackground>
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
        >
          <Text style={styles.btnAddSegmentText}>
            {matchCount >= MAX_MATCHES && promoCount >= MAX_PROMOS
              ? "SHOW LLENO 🚫"
              : "+ AGREGAR SEGMENTO"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.btnSimulate,
            segments.length === 0 && styles.btnDisabled,
          ]}
          onPress={handleVerifyAndSimulate}
          disabled={segments.length === 0}
        >
          <Text style={styles.btnSimulateText}>▶️ SIMULAR SHOW</Text>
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
  container: { flex: 1 },
  headerBox: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E50914",
  },
  showTitle: { color: "#FFF", fontSize: 22, fontWeight: "bold" },
  showSubtitle: { color: "#AAA", fontSize: 13, marginTop: 2 },
  badgesRowHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  ratingBadge: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  ratingBadgeText: { color: "#FFD700", fontWeight: "bold", fontSize: 11 },
  countersRow: { flexDirection: "row", gap: 6 },
  counterBadge: {
    backgroundColor: "#2A2A2A",
    color: "#CCC",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    fontSize: 11,
    fontWeight: "bold",
    overflow: "hidden",
  },
  counterBadgeMax: {
    backgroundColor: "rgba(229, 9, 20, 0.2)",
    color: "#E50914",
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
  },
  financeHeaderCard: {
    width: "100%",
    backgroundColor: "#121212",
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  financeItem: { alignItems: "center" },
  financeLabel: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 2,
  },
  financeValueCost: { color: "#FFD700", fontSize: 13, fontWeight: "bold" },
  financeValueBudget: { color: "#28A745", fontSize: 13, fontWeight: "bold" },
  textRed: { color: "#E50914" },
  financeDivider: { width: 1, height: "80%", backgroundColor: "#333" },
  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
  },
  emptyBox: {
    backgroundColor: "#1E1E1E",
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  emptyIcon: { fontSize: 32, marginBottom: 6 },
  emptyTitle: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  emptyText: { color: "#777", textAlign: "center", fontSize: 13 },

  /* 📐 Estilos para Lista y Grid */
  listContainer: { flexDirection: "column" },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  segmentCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    overflow: "hidden",
  },
  gridCard: {
    width: "48%",
    marginBottom: 12,
  },
  cardBgWrapper: { padding: 14, width: "100%" },
  cardPlainWrapper: { padding: 14, width: "100%" },

  /* 🎨 Bordes Exclusivos */
  borderNormal: { borderLeftColor: "#E50914" },
  borderTitle: { borderLeftColor: "#FFD700", backgroundColor: "#1A1810" },
  borderRivalry: { borderLeftColor: "#FF6B00", backgroundColor: "#1A1410" },

  segmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  segmentOrder: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 9,
    fontWeight: "bold",
  },
  matchBadge: { backgroundColor: "#E50914", color: "#FFF" },
  promoBadge: { backgroundColor: "#2196F3", color: "#FFF" },
  titleBadge: { backgroundColor: "#FFD700", color: "#000" },
  rivalryBadge: { backgroundColor: "#FF6B00", color: "#FFF" },

  exclusiveTitleTag: {
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  exclusiveTitleText: { color: "#FFD700", fontSize: 9, fontWeight: "bold" },

  exclusiveRivalryTag: {
    backgroundColor: "rgba(255, 107, 0, 0.2)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#FF6B00",
  },
  exclusiveRivalryText: { color: "#FF6B00", fontSize: 9, fontWeight: "bold" },

  segmentDetailText: {
    color: "#AAA",
    fontSize: 11,
    marginTop: 6,
    fontWeight: "bold",
  },
  participantsContainer: { marginTop: 6, marginBottom: 8 },
  wrestlerAvatarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 2,
    gap: 6,
  },
  avatarImgSmall: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#333",
    borderWidth: 1,
    borderColor: "#555",
  },
  participantName: { color: "#CCC", fontSize: 12, fontWeight: "600" },
  bandoText: { color: "#777", fontSize: 10 },

  cardActionsFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
  },
  reorderGroup: { flexDirection: "row", gap: 4 },
  btnReorder: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  btnReorderText: { fontSize: 10 },
  actionButtonsRight: { flexDirection: "row", gap: 6 },
  btnCardEdit: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  btnCardEditText: { fontSize: 11 },
  btnCardDelete: {
    backgroundColor: "rgba(229, 9, 20, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  btnCardDeleteText: { fontSize: 11 },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#121212",
    paddingTop: 8,
  },
  btnAddSegment: {
    backgroundColor: "#2A2A2A",
    padding: 14,
    borderRadius: 10,
    flex: 0.48,
    alignItems: "center",
  },
  btnAddSegmentText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  btnSimulate: {
    backgroundColor: "#28A745",
    padding: 14,
    borderRadius: 10,
    flex: 0.48,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.4 },
  btnSimulateText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
});
