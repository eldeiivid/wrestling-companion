import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import CustomBottomSheet from "../ui/CustomBottomSheet";
import {
  PromoType,
  MatchFormat,
  Stipulation,
} from "../../services/bookingService";
import { SaveRosterItem } from "../../services/gameService";

interface AddSegmentModalProps {
  visible: boolean;
  onClose: () => void;
  submitting: boolean;
  roster: SaveRosterItem[];
  titles?: any[];
  rivalries?: any[];
  promoTypes: PromoType[];
  matchFormats: MatchFormat[];
  stipulations: Stipulation[];
  onSaveSegment: (params: {
    segmentType: "MATCH" | "PROMO";
    selectedFormat: string;
    selectedStipulation: string;
    isTitleMatch: boolean;
    selectedTitleId?: string | null;
    selectedRivalryId?: string | null;
    selectedPromoType: string;
    participantsByTeam: { [key: number]: string[] };
  }) => void;
}

export default function AddSegmentModal({
  visible,
  onClose,
  submitting,
  roster,
  titles = [],
  rivalries = [],
  promoTypes,
  matchFormats,
  stipulations,
  onSaveSegment,
}: AddSegmentModalProps) {
  const [segmentType, setSegmentType] = useState<"MATCH" | "PROMO">("MATCH");
  const [selectedFormat, setSelectedFormat] = useState<string>("1v1");
  const [selectedStipulation, setSelectedStipulation] =
    useState<string>("normal");
  const [isTitleMatch, setIsTitleMatch] = useState(false);
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [selectedRivalryId, setSelectedRivalryId] = useState<string | null>(
    null,
  );
  const [selectedPromoType, setSelectedPromoType] =
    useState<string>("self_promo");
  const [participantsByTeam, setParticipantsByTeam] = useState<{
    [key: number]: string[];
  }>({});

  // ==================== DATOS DEL FORMATO / PROMO ====================
  const currentFormatObj = matchFormats.find((f) => f.id === selectedFormat);
  const teamSizes = currentFormatObj?.team_sizes || [1, 1];
  const isTagMatch = teamSizes.some((size) => size > 1);

  // Evaluar si la promo es cara a cara / Call Out / VS
  const currentPromoObj = promoTypes.find((p) => p.id === selectedPromoType);
  const isVsPromo =
    currentPromoObj?.is_vs ||
    selectedPromoType.toLowerCase().includes("vs") ||
    selectedPromoType.toLowerCase().includes("call_out") ||
    selectedPromoType.toLowerCase().includes("confrontation");

  const selectedRosterIds = Object.values(participantsByTeam).flat();
  const selectedWrestlers = roster.filter((r) =>
    selectedRosterIds.includes(r.id),
  );

  // ==================== ASIGNACIÓN DE PARTICIPANTES ====================
  const handleToggleWrestlerForTeam = (teamNum: number, rosterId: string) => {
    setParticipantsByTeam((prev) => {
      const currentTeam = prev[teamNum] || [];
      const isAlreadyInTeam = currentTeam.includes(rosterId);

      if (isAlreadyInTeam) {
        return {
          ...prev,
          [teamNum]: currentTeam.filter((id) => id !== rosterId),
        };
      }

      // Limpiar al luchador de otros bandos si ya estaba seleccionado
      const cleanedPrev = { ...prev };
      Object.keys(cleanedPrev).forEach((key) => {
        cleanedPrev[Number(key)] = (cleanedPrev[Number(key)] || []).filter(
          (id) => id !== rosterId,
        );
      });

      let newParticipants = {
        ...cleanedPrev,
        [teamNum]: [...(cleanedPrev[teamNum] || []), rosterId],
      };

      // ⚡ AUTO-SELECCIÓN DE RIVAL (En Lucha 1v1 O Promo Call Out / VS)
      const isSingleOrVs =
        (segmentType === "MATCH" && !isTagMatch) ||
        (segmentType === "PROMO" && isVsPromo);

      if (isSingleOrVs && teamNum === 1) {
        const activeRivalry = rivalries.find((r) =>
          r.participants?.some(
            (p: any) => p.roster_id === rosterId || p.wrestler_id === rosterId,
          ),
        );

        if (activeRivalry) {
          const rival = activeRivalry.participants?.find(
            (p: any) => (p.roster_id || p.wrestler_id) !== rosterId,
          );

          const rivalId = rival?.roster_id || rival?.wrestler_id;

          if (rivalId) {
            newParticipants = {
              ...newParticipants,
              2: [rivalId],
            };
            setSelectedRivalryId(activeRivalry.id);
          }
        }
      }

      return newParticipants;
    });
  };

  // ==================== FILTRO DE TÍTULOS ====================
  const availableTitles = titles.filter((t) => {
    const titleInfo = t.championships;

    const isTagTitle =
      titleInfo?.type?.toLowerCase() === "tag" ||
      titleInfo?.name?.toLowerCase().includes("tag team") ||
      titleInfo?.name?.toLowerCase().includes("parejas");

    if (isTagMatch && !isTagTitle) return false;
    if (!isTagMatch && isTagTitle) return false;

    const isHeldBySelectedWrestler =
      (t.holder_id && selectedRosterIds.includes(t.holder_id)) ||
      (t.holder_2_id && selectedRosterIds.includes(t.holder_2_id));

    if (isHeldBySelectedWrestler) return true;

    const isVacant = !t.holder_id && !t.holder_2_id;
    if (!isVacant) return false;

    if (selectedWrestlers.length > 0) {
      const selectedGenders = selectedWrestlers.map(
        (w) => (w as any).wrestlers?.gender || (w as any).gender,
      );
      const titleGender = titleInfo?.gender;

      if (titleGender && titleGender !== "INTERGENDER") {
        const matchesGender = selectedGenders.every(
          (g) => !g || g.toUpperCase() === titleGender.toUpperCase(),
        );
        if (!matchesGender) return false;
      }
    }

    return true;
  });

  const handleSave = () => {
    if (segmentType === "MATCH" && isTitleMatch && !selectedTitleId) {
      Alert.alert(
        "Atención",
        "Debes seleccionar qué campeonato estará en juego.",
      );
      return;
    }

    onSaveSegment({
      segmentType,
      selectedFormat,
      selectedStipulation,
      isTitleMatch,
      selectedTitleId: isTitleMatch ? selectedTitleId : null,
      selectedRivalryId,
      selectedPromoType,
      participantsByTeam,
    });
  };

  const filteredStipulations = stipulations.filter(
    (s) => !s.allowed_formats || s.allowed_formats.includes(selectedFormat),
  );

  return (
    <CustomBottomSheet visible={visible} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.modalTitle}>Nuevo Segmento</Text>

        {/* Tab Selector */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "MATCH" && styles.tabButtonActive,
            ]}
            onPress={() => {
              setSegmentType("MATCH");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
            }}
          >
            <Text style={styles.tabText}>🤼 LUCHA</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "PROMO" && styles.tabButtonActive,
            ]}
            onPress={() => {
              setSegmentType("PROMO");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
            }}
          >
            <Text style={styles.tabText}>🎤 PROMO</Text>
          </TouchableOpacity>
        </View>

        {/* Formulario de Lucha */}
        {segmentType === "MATCH" ? (
          <View>
            <Text style={styles.label}>Formato de Lucha:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipRow}
            >
              {matchFormats.map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[
                    styles.chip,
                    selectedFormat === f.id && styles.chipSelected,
                  ]}
                  onPress={() => {
                    setSelectedFormat(f.id);
                    setParticipantsByTeam({});
                    setSelectedTitleId(null);
                    setSelectedRivalryId(null);
                  }}
                >
                  <Text style={styles.chipText}>{f.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Estipulación:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipRow}
            >
              {filteredStipulations.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.chip,
                    selectedStipulation === s.id && styles.chipSelected,
                  ]}
                  onPress={() => setSelectedStipulation(s.id)}
                >
                  <Text style={styles.chipText}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => {
                const nextState = !isTitleMatch;
                setIsTitleMatch(nextState);
                if (!nextState) setSelectedTitleId(null);
              }}
            >
              <Text style={{ fontSize: 18 }}>{isTitleMatch ? "☑️" : "🔲"}</Text>
              <Text style={styles.checkboxLabel}>🏆 Lucha por Campeonato</Text>
            </TouchableOpacity>

            {isTitleMatch && (
              <View style={styles.titleSelectorContainer}>
                <Text style={styles.label}>Seleccionar Título en Juego:</Text>
                {availableTitles.length === 0 ? (
                  <Text style={styles.noTitlesText}>
                    No hay campeonatos elegibles para este tipo de lucha (
                    {isTagMatch ? "Parejas" : "Individual"}).
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipRow}
                  >
                    {availableTitles.map((t) => {
                      const titleName = t.championships?.name || "Campeonato";
                      const isSelected = selectedTitleId === t.id;
                      const isHeld =
                        (t.holder_id &&
                          selectedRosterIds.includes(t.holder_id)) ||
                        (t.holder_2_id &&
                          selectedRosterIds.includes(t.holder_2_id));

                      return (
                        <TouchableOpacity
                          key={t.id}
                          style={[
                            styles.chip,
                            isSelected && styles.chipSelected,
                          ]}
                          onPress={() => setSelectedTitleId(t.id)}
                        >
                          <Text style={styles.chipText}>
                            🏆 {titleName} {isHeld ? "(Defensa)" : "(Vacante)"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            {/* Participantes de la Lucha por Bando */}
            {teamSizes.map((size, index) => {
              const teamNum = index + 1;
              return (
                <View key={`team-${teamNum}`} style={styles.teamContainer}>
                  <Text style={styles.teamTitle}>
                    BANDO {teamNum} ({participantsByTeam[teamNum]?.length || 0}{" "}
                    / {size})
                  </Text>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {roster.map((item) => {
                      const isSelected = (
                        participantsByTeam[teamNum] || []
                      ).includes(item.id);
                      return (
                        <TouchableOpacity
                          key={`w-${teamNum}-${item.id}`}
                          style={[
                            styles.wrestlerChip,
                            isSelected && styles.wrestlerChipSelected,
                          ]}
                          onPress={() =>
                            handleToggleWrestlerForTeam(teamNum, item.id)
                          }
                        >
                          <Text style={styles.wrestlerChipText}>
                            {item.wrestlers?.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              );
            })}
          </View>
        ) : (
          /* Formulario de Promo */
          <View>
            <Text style={styles.label}>Tipo de Promo:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipRow}
            >
              {promoTypes.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.chip,
                    selectedPromoType === p.id && styles.chipSelected,
                  ]}
                  onPress={() => {
                    setSelectedPromoType(p.id);
                    setParticipantsByTeam({});
                    setSelectedRivalryId(null);
                  }}
                >
                  <Text style={styles.chipText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* SI ES UNA PROMO VS / CALL OUT: Se muestran Bando 1 y Bando 2 */}
            {isVsPromo ? (
              <View>
                {[1, 2].map((teamNum) => (
                  <View
                    key={`promo-team-${teamNum}`}
                    style={styles.teamContainer}
                  >
                    <Text style={styles.teamTitle}>
                      {teamNum === 1
                        ? "🎤 BANDO 1 (Desafiante / Promo)"
                        : "🗣️ BANDO 2 (Desafiado / Rival)"}
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                    >
                      {roster.map((item) => {
                        const isSelected = (
                          participantsByTeam[teamNum] || []
                        ).includes(item.id);
                        return (
                          <TouchableOpacity
                            key={`promo-w-${teamNum}-${item.id}`}
                            style={[
                              styles.wrestlerChip,
                              isSelected && styles.wrestlerChipSelected,
                            ]}
                            onPress={() =>
                              handleToggleWrestlerForTeam(teamNum, item.id)
                            }
                          >
                            <Text style={styles.wrestlerChipText}>
                              {item.wrestlers?.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                ))}
              </View>
            ) : (
              /* SI ES UNA PROMO INDIVIDUAL: Solo Bando 1 */
              <View>
                <Text style={styles.label}>Seleccionar Luchador(es):</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {roster.map((item) => {
                    const isSelected = (participantsByTeam[1] || []).includes(
                      item.id,
                    );
                    return (
                      <TouchableOpacity
                        key={`promo-w-${item.id}`}
                        style={[
                          styles.wrestlerChip,
                          isSelected && styles.wrestlerChipSelected,
                        ]}
                        onPress={() => handleToggleWrestlerForTeam(1, item.id)}
                      >
                        <Text style={styles.wrestlerChipText}>
                          {item.wrestlers?.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.btnSaveModal}
          onPress={handleSave}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnSaveModalText}>GUARDAR SEGMENTO</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </CustomBottomSheet>
  );
}

const styles = StyleSheet.create({
  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
  },
  tabRow: { flexDirection: "row", marginBottom: 14 },
  tabButton: {
    flex: 0.5,
    padding: 10,
    alignItems: "center",
    backgroundColor: "#2A2A2A",
    borderRadius: 8,
    marginRight: 4,
  },
  tabButtonActive: { backgroundColor: "#E50914" },
  tabText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  label: {
    color: "#AAA",
    fontSize: 12,
    marginTop: 10,
    marginBottom: 6,
    fontWeight: "bold",
  },
  chipRow: { marginBottom: 8 },
  chip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 6,
  },
  chipSelected: { backgroundColor: "#E50914" },
  chipText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  checkboxLabel: { color: "#FFF", marginLeft: 8, fontWeight: "bold" },
  titleSelectorContainer: {
    backgroundColor: "#1A1A1A",
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  noTitlesText: {
    color: "#777",
    fontSize: 12,
    fontStyle: "italic",
    paddingVertical: 4,
  },
  teamContainer: {
    backgroundColor: "#121212",
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  teamTitle: {
    color: "#E50914",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
  },
  wrestlerChip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
  },
  wrestlerChipSelected: { backgroundColor: "#4CAF50" },
  wrestlerChipText: { color: "#FFF", fontSize: 12 },
  btnSaveModal: {
    backgroundColor: "#4CAF50",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },
  btnSaveModalText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
});
