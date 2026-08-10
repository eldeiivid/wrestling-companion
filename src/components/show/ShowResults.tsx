import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  TextInput,
  ImageBackground,
} from "react-native";
import {
  BookingSegment,
  bookingService,
  RivalryEffectType,
  SegmentParticipant,
} from "../../services/bookingService";
import { supabase } from "../../lib/supabase";

interface ShowResultsProps {
  segments: BookingSegment[];
  currentWeek: number;
  rivalries?: any[];
  onFinishShow: () => void;
  onBackToBooking?: () => void;
  saveId: string;
  enableFinances: boolean;
  onProcessFinancesWithIncomes: (incomes: {
    bonus: number;
    sponsorship: number;
    merch: number;
    network: number;
    other: number;
  }) => Promise<void>;
}

interface SegmentResultState {
  segmentId: string;
  rating: number;
  winnerTeamNumber: number | null;
  finishType: string;
  rivalryEffects: { [rivalryId: string]: RivalryEffectType };
}

const STAR_OPTIONS = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];

const EXISTING_RIVALRY_EFFECTS: { id: RivalryEffectType; label: string }[] = [
  { id: "NONE", label: "➖ Sin Cambio" },
  { id: "INCREASE_1", label: "🔥 +1 Nivel" },
  { id: "INCREASE_2", label: "🔥🔥 +2 Niveles" },
  { id: "END", label: "🏁 Finalizar Feudo" },
];

const NEW_RIVALRY_EFFECTS: { id: RivalryEffectType; label: string }[] = [
  { id: "NONE", label: "➖ Sin Cambio" },
  { id: "START", label: "⚡ Iniciar Nueva Rivalidad" },
];

export default function ShowResults({
  segments,
  currentWeek,
  rivalries = [],
  onFinishShow,
  onBackToBooking,
  saveId,
  enableFinances,
  onProcessFinancesWithIncomes,
}: ShowResultsProps) {
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSummaryPhase, setIsSummaryPhase] = useState(false);

  const [segmentTitlesMap, setSegmentTitlesMap] = useState<{
    [segId: string]: any;
  }>({});

  // 💵 ESTADOS PARA LOS INGRESOS MANUALES TEMÁTICOS DE WRESTLING
  const [networkIncome, setNetworkIncome] = useState("");
  const [ticketsIncome, setTicketsIncome] = useState("");
  const [adsIncome, setAdsIncome] = useState("");
  const [promosIncome, setPromosIncome] = useState("");
  const [mitbBonus, setMitbBonus] = useState("");
  const [rumbleBonus, setRumbleBonus] = useState("");
  const [ecBonus, setEcBonus] = useState("");
  const [rosterSoldIncome, setRosterSoldIncome] = useState("");
  const [otherIncome, setOtherIncome] = useState("");

  const [resultsState, setResultsState] = useState<{
    [segmentId: string]: SegmentResultState;
  }>(() => {
    const initialState: { [segmentId: string]: SegmentResultState } = {};
    segments.forEach((seg) => {
      initialState[seg.id] = {
        segmentId: seg.id,
        rating: seg.rating || 3.0,
        winnerTeamNumber: seg.match_details?.winner_team_number || null,
        finishType: seg.match_details?.finish_type || "Pinfall",
        rivalryEffects: {},
      };
    });
    return initialState;
  });

  useEffect(() => {
    async function loadSegmentTitles() {
      try {
        const titleMap: { [segId: string]: any } = {};
        for (const seg of segments) {
          if (
            seg.type === "MATCH" &&
            seg.match_details?.is_title_match &&
            seg.match_details?.title_id
          ) {
            const { data: titleData } = await supabase
              .from("save_titles")
              .select(
                `
                id,
                championships ( id, name, image_url )
              `,
              )
              .eq("id", seg.match_details.title_id)
              .maybeSingle();

            if (titleData?.championships) {
              titleMap[seg.id] = titleData.championships;
            }
          }
        }
        setSegmentTitlesMap(titleMap);
      } catch (err) {
        console.error("Error cargando títulos en ShowResults:", err);
      }
    }
    loadSegmentTitles();
  }, [segments]);

  const currentSegment = segments[currentStep];
  const res = currentSegment ? resultsState[currentSegment.id] : null;

  const handleRatingChange = (segmentId: string, rating: number) => {
    setResultsState((prev) => ({
      ...prev,
      [segmentId]: { ...prev[segmentId], rating },
    }));
  };

  const handleWinnerChange = (segmentId: string, teamNum: number) => {
    setResultsState((prev) => ({
      ...prev,
      [segmentId]: {
        ...prev[segmentId],
        winnerTeamNumber:
          prev[segmentId]?.winnerTeamNumber === teamNum ? null : teamNum,
      },
    }));
  };

  const handleRivalryEffectChange = (
    segmentId: string,
    keyId: string,
    effect: RivalryEffectType,
  ) => {
    setResultsState((prev) => ({
      ...prev,
      [segmentId]: {
        ...prev[segmentId],
        rivalryEffects: {
          ...(prev[segmentId]?.rivalryEffects || {}),
          [keyId]: effect,
        },
      },
    }));
  };

  const getWrestlerInfo = (p: SegmentParticipant) => {
    const rawRoster: any = p.roster;
    const rosterItem = Array.isArray(rawRoster) ? rawRoster[0] : rawRoster;
    const rawWrestler =
      rosterItem?.wrestlers || (p as any).wrestlers || rosterItem;
    const wrestlerData = Array.isArray(rawWrestler)
      ? rawWrestler[0]
      : rawWrestler;

    return {
      name: wrestlerData?.name || "Luchador",
      image: wrestlerData?.image_url || "https://via.placeholder.com/100",
    };
  };

  const handleNextStep = () => {
    if (currentSegment?.type === "MATCH" && !res?.winnerTeamNumber) {
      Alert.alert(
        "Ganador Requerido 🏆",
        "Debes seleccionar un bando ganador antes de continuar.",
      );
      return;
    }

    if (currentStep < segments.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsSummaryPhase(true);
    }
  };

  const handlePrevStep = () => {
    if (isSummaryPhase) {
      setIsSummaryPhase(false);
      return;
    }
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSaveAndFinish = async () => {
    try {
      setSubmitting(true);

      for (const seg of segments) {
        const segRes = resultsState[seg.id];
        if (segRes) {
          await bookingService.saveMatchResult({
            segmentId: seg.id,
            rating: segRes.rating,
            winnerTeamNumber: segRes.winnerTeamNumber || undefined,
            finishType: segRes.finishType,
            rivalryEffects: segRes.rivalryEffects,
            currentWeek: currentWeek,
          });
        }
      }

      if (enableFinances) {
        const totalBonus =
          (Number(mitbBonus) || 0) +
          (Number(rumbleBonus) || 0) +
          (Number(ecBonus) || 0);

        const totalSponsorship =
          (Number(adsIncome) || 0) + (Number(ticketsIncome) || 0);

        const totalMerch = Number(promosIncome) || 0;
        const totalNetwork = Number(networkIncome) || 0;
        const totalOther =
          (Number(rosterSoldIncome) || 0) + (Number(otherIncome) || 0);

        await onProcessFinancesWithIncomes({
          bonus: totalBonus,
          sponsorship: totalSponsorship,
          merch: totalMerch,
          network: totalNetwork,
          other: totalOther,
        });
      }

      onFinishShow();
    } catch (error: any) {
      console.error("Error al guardar resultados:", error);
      Alert.alert("Error", "No se pudieron guardar los resultados.");
    } finally {
      setSubmitting(false);
    }
  };

  if (segments.length === 0) return null;

  // ==================== FASE FINAL: RESUMEN DEL SHOW ====================
  if (isSummaryPhase) {
    const totalRatingSum = Object.values(resultsState).reduce(
      (acc, curr) => acc + curr.rating,
      0,
    );
    const avgRating = (totalRatingSum / segments.length).toFixed(1);

    return (
      <View style={styles.container}>
        <View style={styles.headerTitleBox}>
          <Text style={styles.title}>Resumen del Show 📊</Text>
          <Text style={styles.subtitle}>
            Resultados finales de la semana {currentWeek}
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <View style={styles.summaryCard}>
            <Text style={styles.summaryMainRating}>⭐ {avgRating} / 5.0</Text>
            <Text style={styles.summaryRatingLabel}>Calificación Promedio</Text>
          </View>

          {enableFinances && (
            <View style={styles.manualIncomesCard}>
              <Text style={styles.manualIncomesTitle}>
                💵 Registro Manual de Ingresos del Show
              </Text>
              <Text style={styles.manualIncomesSub}>
                Introduce las ganancias generadas por este evento:
              </Text>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>📺 Network:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={networkIncome}
                  onChangeText={setNetworkIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>🎟️ Entradas:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={ticketsIncome}
                  onChangeText={setTicketsIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>📢 Anuncios:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={adsIncome}
                  onChangeText={setAdsIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>🎤 Promos:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={promosIncome}
                  onChangeText={setPromosIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>
                  💼 Bono Money in the Bank:
                </Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={mitbBonus}
                  onChangeText={setMitbBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>👑 Bono de Royal Rumble:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={rumbleBonus}
                  onChangeText={setRumbleBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>
                  ⛓️ Bono de Elimination Chamber:
                </Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={ecBonus}
                  onChangeText={setEcBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>🤝 Roster vendido:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={rosterSoldIncome}
                  onChangeText={setRosterSoldIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>💰 Otros:</Text>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#666"
                  value={otherIncome}
                  onChangeText={setOtherIncome}
                />
              </View>
            </View>
          )}

          {segments.map((seg, idx) => {
            const isMatch = seg.type === "MATCH";
            const segRes = resultsState[seg.id];
            const winningTeam = isMatch
              ? (seg.participants || []).filter(
                  (p) => p.team_number === segRes?.winnerTeamNumber,
                )
              : [];
            const championshipInfo = segmentTitlesMap[seg.id];

            return (
              <View key={`summary-${seg.id}`} style={styles.summaryItemBox}>
                <View style={styles.summaryItemHeader}>
                  <Text style={styles.summaryIndex}>#{idx + 1}</Text>
                  <Text
                    style={[
                      styles.typeBadgeLarge,
                      isMatch ? styles.matchBadge : styles.promoBadge,
                    ]}
                  >
                    {isMatch ? "🤼 MATCH" : "🎤 PROMO"}
                  </Text>
                  <Text style={styles.summaryStars}>⭐ {segRes?.rating}</Text>
                </View>

                {championshipInfo && (
                  <View style={styles.summaryTitleRow}>
                    {championshipInfo.image_url ? (
                      <Image
                        source={{ uri: championshipInfo.image_url }}
                        style={styles.summaryTitleImg}
                      />
                    ) : null}
                    <Text style={styles.summaryTitleText}>
                      🏆 {championshipInfo.name}
                    </Text>
                  </View>
                )}

                {isMatch ? (
                  <View style={styles.summaryWinnerSection}>
                    <Text style={styles.summaryDetailLabel}>🏆 Ganador:</Text>
                    {winningTeam.length > 0 ? (
                      <View style={styles.summaryWinnerAvatarsRow}>
                        {winningTeam.map((p, wIdx) => {
                          const info = getWrestlerInfo(p);
                          return (
                            <View
                              key={`sum-win-${wIdx}`}
                              style={styles.summaryWinnerItem}
                            >
                              <Image
                                source={{ uri: info.image }}
                                style={styles.summaryMiniAvatar}
                              />
                              <Text style={styles.summaryWinnerName}>
                                {info.name}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={styles.highlightText}>
                        Empate / Sin Ganador
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.summaryDetailText}>
                    🎤 Tipo:{" "}
                    <Text style={styles.highlightText}>
                      {seg.promo_details?.promo_types?.name || "Promo"}
                    </Text>
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.bottomNavRow}>
          <TouchableOpacity style={styles.btnBackStep} onPress={handlePrevStep}>
            <Text style={styles.btnBackStepText}>← Volver</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnSaveFinal}
            onPress={handleSaveAndFinish}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnSaveFinalText}>
                FINALIZAR Y AVANZAR 🏁
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ==================== FASE PASO A PASO (WIZARD) ====================
  const isMatch = currentSegment.type === "MATCH";
  const isTitleMatch = currentSegment.match_details?.is_title_match;
  const championshipInfo = segmentTitlesMap[currentSegment.id];

  const teamsMap: { [teamNum: number]: SegmentParticipant[] } = {};
  (currentSegment.participants || []).forEach((p) => {
    if (!teamsMap[p.team_number]) teamsMap[p.team_number] = [];
    teamsMap[p.team_number].push(p);
  });
  const teamNumbers = Object.keys(teamsMap)
    .map(Number)
    .sort((a, b) => a - b);

  const promoTypeId =
    currentSegment.promo_details?.promo_type_id?.toLowerCase() || "";
  const isFeudPromo =
    promoTypeId.includes("call_out") ||
    promoTypeId.includes("confrontation") ||
    promoTypeId.includes("vs") ||
    currentSegment.promo_details?.promo_types?.is_vs;

  const showRivalrySection = isMatch || isFeudPromo;

  const segmentRosterIds = (currentSegment.participants || [])
    .map((p) => p.wrestler_id)
    .filter(Boolean);

  const activeRivalriesInSegment = rivalries.filter((r) => {
    const partRosterIds = (r.participants || []).map((p: any) => p.roster_id);
    return partRosterIds.some((id: string) => segmentRosterIds.includes(id));
  });

  const hasExistingRivalry = activeRivalriesInSegment.length > 0;

  const stipulationObj: any = currentSegment.match_details?.stipulations;
  const stipulationImage = stipulationObj?.image_url;

  const renderCardContent = () => (
    <View style={styles.matchupInner}>
      {isMatch && teamNumbers.length === 2 ? (
        <View style={styles.vsRow}>
          <View style={styles.teamColPreview}>
            <Text style={styles.teamLabel}>BANDO 1</Text>
            <View style={styles.avatarsRow}>
              {teamsMap[teamNumbers[0]]?.map((p, i) => {
                const info = getWrestlerInfo(p);
                return (
                  <View key={`t1-${i}`} style={styles.wrestlerAvatarBox}>
                    <Image
                      source={{ uri: info.image }}
                      style={styles.avatarImg}
                    />
                    <Text style={styles.avatarName} numberOfLines={1}>
                      {info.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.vsCircle}>
            <Text style={styles.vsText}>VS</Text>
          </View>

          <View style={styles.teamColPreview}>
            <Text style={styles.teamLabel}>BANDO 2</Text>
            <View style={styles.avatarsRow}>
              {teamsMap[teamNumbers[1]]?.map((p, i) => {
                const info = getWrestlerInfo(p);
                return (
                  <View key={`t2-${i}`} style={styles.wrestlerAvatarBox}>
                    <Image
                      source={{ uri: info.image }}
                      style={styles.avatarImg}
                    />
                    <Text style={styles.avatarName} numberOfLines={1}>
                      {info.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.singleTeamPreview}>
          <Text style={styles.teamLabel}>
            {isMatch
              ? "PARTICIPANTES DE LA LUCHA"
              : "PROTAGONISTAS DE LA PROMO"}
          </Text>
          <View style={styles.avatarsRowMulti}>
            {(currentSegment.participants || []).map((p, i) => {
              const info = getWrestlerInfo(p);
              return (
                <View key={`multi-${i}`} style={styles.wrestlerAvatarBox}>
                  <Image
                    source={{ uri: info.image }}
                    style={styles.avatarImg}
                  />
                  <Text style={styles.avatarName} numberOfLines={1}>
                    {info.name}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      <Text style={styles.formatSubtitle}>
        {isMatch
          ? `${currentSegment.match_details?.match_format_id?.toUpperCase()} • ${currentSegment.match_details?.stipulation_id?.toUpperCase()}`
          : `TIPO: ${currentSegment.promo_details?.promo_types?.name?.toUpperCase() || currentSegment.promo_details?.promo_type_id?.toUpperCase()}`}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.stepHeaderBox}>
        <View style={styles.stepHeaderTopRow}>
          {onBackToBooking && (
            <TouchableOpacity
              style={styles.btnReturnBooking}
              onPress={() => {
                Alert.alert(
                  "Editar Cartelera",
                  "¿Deseas volver a la cartelera para modificar los segmentos?",
                  [
                    { text: "Cancelar", style: "cancel" },
                    { text: "Sí, volver", onPress: onBackToBooking },
                  ],
                );
              }}
            >
              <Text style={styles.btnReturnBookingText}>
                ⬅️ Editar Cartelera
              </Text>
            </TouchableOpacity>
          )}
          <Text style={styles.stepIndicator}>
            SEGMENTO {currentStep + 1} DE {segments.length}
          </Text>
        </View>

        <Text
          style={[
            styles.typeBadgeLarge,
            isMatch ? styles.matchBadge : styles.promoBadge,
          ]}
        >
          {isMatch ? "🤼 COMBATE" : "🎤 PROMO / SEGMENTO"}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {isTitleMatch && (
          <View style={styles.titleMatchCard}>
            {championshipInfo?.image_url ? (
              <Image
                source={{ uri: championshipInfo.image_url }}
                style={styles.titleChampionshipImg}
              />
            ) : null}
            <View>
              <Text style={styles.titleMatchText}>LUCHA POR EL CAMPEONATO</Text>
              <Text style={styles.titleMatchName}>
                {championshipInfo?.name || "Campeonato en Juego"}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.matchupCard}>
          {stipulationImage ? (
            <ImageBackground
              source={{ uri: stipulationImage }}
              style={styles.matchupBgWrapper}
              imageStyle={{ borderRadius: 12, opacity: 0.2 }}
            >
              {renderCardContent()}
            </ImageBackground>
          ) : (
            renderCardContent()
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.label}>
            ⭐ Calificación del Combate / Segmento:
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
          >
            {STAR_OPTIONS.map((star) => (
              <TouchableOpacity
                key={`star-${star}`}
                style={[
                  styles.starChip,
                  res?.rating === star && styles.starChipSelected,
                ]}
                onPress={() => handleRatingChange(currentSegment.id, star)}
              >
                <Text
                  style={[
                    styles.starChipText,
                    res?.rating === star && styles.starChipTextSelected,
                  ]}
                >
                  ⭐ {star}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isMatch && (
          <View style={styles.sectionCard}>
            <Text style={styles.label}>🏆 Selecciona al Bando Ganador:</Text>
            <View style={styles.winnerRow}>
              {teamNumbers.map((teamNum) => {
                const isWinner = res?.winnerTeamNumber === teamNum;
                const members = teamsMap[teamNum] || [];

                return (
                  <TouchableOpacity
                    key={`winner-btn-${teamNum}`}
                    style={[
                      styles.winnerBtn,
                      isWinner && styles.winnerBtnActive,
                    ]}
                    onPress={() =>
                      handleWinnerChange(currentSegment.id, teamNum)
                    }
                  >
                    <View style={styles.winnerBtnContent}>
                      <Text style={styles.winnerBandoTag}>BANDO {teamNum}</Text>
                      <View style={styles.winnerAvatarsRow}>
                        {members.map((p, mIdx) => {
                          const info = getWrestlerInfo(p);
                          return (
                            <View
                              key={`win-avatar-${mIdx}`}
                              style={styles.winnerAvatarItem}
                            >
                              <Image
                                source={{ uri: info.image }}
                                style={styles.winnerMiniAvatar}
                              />
                              <Text
                                style={[
                                  styles.winnerBtnText,
                                  isWinner && styles.winnerBtnTextActive,
                                ]}
                                numberOfLines={1}
                              >
                                {info.name}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                    <Text style={styles.winnerRadioIcon}>
                      {isWinner ? "✅" : "🔘"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {showRivalrySection && (
          <View style={styles.sectionCard}>
            <Text style={styles.label}>
              🔥 Impacto en Feudos / Rivalidades:
            </Text>

            {hasExistingRivalry ? (
              activeRivalriesInSegment.map((riv) => {
                const currentEffect = res?.rivalryEffects[riv.id] || "NONE";
                return (
                  <View key={`riv-${riv.id}`} style={styles.rivalrySubBox}>
                    <Text style={styles.rivalryTitle}>
                      Feudo Activo (Nivel {riv.level})
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.chipRow}
                    >
                      {EXISTING_RIVALRY_EFFECTS.map((eff) => (
                        <TouchableOpacity
                          key={`eff-${eff.id}`}
                          style={[
                            styles.chip,
                            currentEffect === eff.id && styles.chipSelected,
                          ]}
                          onPress={() =>
                            handleRivalryEffectChange(
                              currentSegment.id,
                              riv.id,
                              eff.id,
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.chipText,
                              currentEffect === eff.id &&
                                styles.chipTextSelected,
                            ]}
                          >
                            {eff.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                );
              })
            ) : (
              <View style={styles.rivalrySubBox}>
                <Text style={styles.rivalryTitle}>
                  ⚡ Sin Rivalidad Activa Previa
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.chipRow}
                >
                  {NEW_RIVALRY_EFFECTS.map((eff) => {
                    const currentEffect = res?.rivalryEffects["NEW"] || "NONE";
                    return (
                      <TouchableOpacity
                        key={`eff-new-${eff.id}`}
                        style={[
                          styles.chip,
                          currentEffect === eff.id && styles.chipSelected,
                        ]}
                        onPress={() =>
                          handleRivalryEffectChange(
                            currentSegment.id,
                            "NEW",
                            eff.id,
                          )
                        }
                      >
                        <Text
                          style={[
                            styles.chipText,
                            currentEffect === eff.id && styles.chipTextSelected,
                          ]}
                        >
                          {eff.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNavRow}>
        {currentStep > 0 && (
          <TouchableOpacity style={styles.btnBackStep} onPress={handlePrevStep}>
            <Text style={styles.btnBackStepText}>← Anterior</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.btnNextStep} onPress={handleNextStep}>
          <Text style={styles.btnNextStepText}>
            {currentStep < segments.length - 1
              ? "Siguiente ➔"
              : "Ver Resumen 📋"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  stepHeaderBox: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#333",
  },
  stepHeaderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 6,
  },
  btnReturnBooking: {
    backgroundColor: "rgba(229, 9, 20, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
  },
  btnReturnBookingText: {
    color: "#E50914",
    fontSize: 11,
    fontWeight: "bold",
  },
  stepIndicator: {
    color: "#888",
    fontSize: 11,
    fontWeight: "bold",
  },
  typeBadgeLarge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "bold",
  },
  matchBadge: { backgroundColor: "#E50914", color: "#FFF" },
  promoBadge: { backgroundColor: "#2196F3", color: "#FFF" },

  titleMatchCard: {
    backgroundColor: "#1A1A1A",
    borderWidth: 1,
    borderColor: "#FFD700",
    padding: 10,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  titleChampionshipImg: { width: 38, height: 38, resizeMode: "contain" },
  titleMatchText: { color: "#FFD700", fontWeight: "bold", fontSize: 11 },
  titleMatchName: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },

  matchupCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#333",
    overflow: "hidden",
  },
  matchupBgWrapper: { padding: 16, width: "100%" },
  matchupInner: { padding: 4, width: "100%", alignItems: "center" },

  vsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  teamColPreview: { flex: 1, alignItems: "center" },
  teamLabel: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 8,
  },
  avatarsRow: { flexDirection: "row", gap: 6, justifyContent: "center" },
  avatarsRowMulti: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    flexWrap: "wrap",
  },
  wrestlerAvatarBox: { alignItems: "center", width: 64 },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#444",
    backgroundColor: "#2A2A2A",
  },
  avatarName: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "bold",
    marginTop: 4,
    textAlign: "center",
  },
  vsCircle: {
    backgroundColor: "#E50914",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8,
  },
  vsText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  singleTeamPreview: { alignItems: "center", width: "100%" },
  formatSubtitle: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 12,
  },
  sectionCard: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  label: { color: "#FFF", fontSize: 13, fontWeight: "bold", marginBottom: 8 },
  chipRow: { marginBottom: 4 },
  starChip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 6,
  },
  starChipSelected: { backgroundColor: "#FFD700" },
  starChipText: { color: "#AAA", fontWeight: "bold", fontSize: 13 },
  starChipTextSelected: { color: "#000" },

  winnerRow: { gap: 8 },
  winnerBtn: {
    backgroundColor: "#2A2A2A",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#333",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  winnerBtnActive: { backgroundColor: "#1B4D22", borderColor: "#28A745" },
  winnerBtnContent: { flex: 1 },
  winnerBandoTag: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 4,
  },
  winnerAvatarsRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
  winnerAvatarItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  winnerMiniAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#111",
  },
  winnerBtnText: { color: "#CCC", fontSize: 13, fontWeight: "bold" },
  winnerBtnTextActive: { color: "#FFF" },
  winnerRadioIcon: { fontSize: 16, marginLeft: 8 },

  rivalrySubBox: {
    backgroundColor: "#121212",
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#333",
  },
  rivalryTitle: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
  },
  chip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
  },
  chipSelected: { backgroundColor: "#E50914" },
  chipText: { color: "#888", fontSize: 12 },
  chipTextSelected: { color: "#FFF", fontWeight: "bold" },
  bottomNavRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: "#121212",
    paddingTop: 10,
    gap: 8,
  },
  btnBackStep: {
    flex: 0.4,
    backgroundColor: "#2A2A2A",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  btnBackStepText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  btnNextStep: {
    flex: 0.6,
    backgroundColor: "#28A745",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  btnNextStepText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  headerTitleBox: { marginBottom: 14 },
  title: { color: "#FFF", fontSize: 20, fontWeight: "bold" },
  subtitle: { color: "#AAA", fontSize: 13, marginTop: 4 },
  summaryCard: {
    backgroundColor: "#1E1E1E",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  summaryMainRating: { color: "#FFD700", fontSize: 26, fontWeight: "bold" },
  summaryRatingLabel: {
    color: "#888",
    fontSize: 12,
    marginTop: 4,
    fontWeight: "bold",
  },
  manualIncomesCard: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#28A745",
  },
  manualIncomesTitle: {
    color: "#28A745",
    fontWeight: "bold",
    fontSize: 14,
    marginBottom: 4,
  },
  manualIncomesSub: { color: "#888", fontSize: 11, marginBottom: 12 },
  inputRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  inputLabel: { color: "#CCC", fontSize: 12, flex: 1 },
  inputField: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    width: 100,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "bold",
    borderWidth: 1,
    borderColor: "#333",
  },
  summaryItemBox: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#E50914",
  },
  summaryItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  summaryIndex: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  summaryStars: {
    color: "#FFD700",
    fontWeight: "bold",
    fontSize: 12,
    marginLeft: "auto",
  },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 4,
  },
  summaryTitleImg: { width: 22, height: 22, resizeMode: "contain" },
  summaryTitleText: { color: "#FFD700", fontSize: 11, fontWeight: "bold" },
  summaryDetailText: { color: "#AAA", fontSize: 12 },
  summaryWinnerSection: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryDetailLabel: { color: "#AAA", fontSize: 12 },
  summaryWinnerAvatarsRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    flexWrap: "wrap",
  },
  summaryWinnerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  summaryMiniAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#111",
  },
  summaryWinnerName: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  highlightText: { color: "#FFF", fontWeight: "bold" },
  btnSaveFinal: {
    flex: 1,
    backgroundColor: "#28A745",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  btnSaveFinalText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
});
