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
import {
  Trophy,
  Star,
  Flame,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Tv,
  Ticket,
  Megaphone,
  Mic,
  Briefcase,
  Crown,
  DollarSign,
  Users,
  Shield,
} from "lucide-react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface ShowResultsProps {
  segments: BookingSegment[];
  currentWeek: number;
  rivalries?: any[];
  onFinishShow: () => void;
  onBackToBooking?: () => void;
  saveId: string;
  enableFinances: boolean;
  brandColor?: string;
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
  { id: "NONE", label: "SIN CAMBIO" },
  { id: "INCREASE_1", label: "+1 NIVEL" },
  { id: "INCREASE_2", label: "+2 NIVELES" },
  { id: "END", label: "FINALIZAR FEUDO" },
];

const NEW_RIVALRY_EFFECTS: { id: RivalryEffectType; label: string }[] = [
  { id: "NONE", label: "SIN CAMBIO" },
  { id: "START", label: "INICIAR NUEVA RIVALIDAD" },
];

export default function ShowResults({
  segments,
  currentWeek,
  rivalries = [],
  onFinishShow,
  onBackToBooking,
  saveId,
  enableFinances,
  brandColor = DEFAULT_BRAND_COLOR,
  onProcessFinancesWithIncomes,
}: ShowResultsProps) {
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isSummaryPhase, setIsSummaryPhase] = useState(false);

  const [segmentTitlesMap, setSegmentTitlesMap] = useState<{
    [segId: string]: any;
  }>({});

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
      name: (wrestlerData?.name || "LUCHADOR").toUpperCase(),
      image: wrestlerData?.image_url,
    };
  };

  const handleNextStep = () => {
    if (currentSegment?.type === "MATCH" && !res?.winnerTeamNumber) {
      Alert.alert(
        "GANADOR REQUERIDO",
        "DEBES SELECCIONAR UN BANDO GANADOR ANTES DE CONTINUAR.",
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
          <Text style={styles.title}>RESUMEN DEL SHOW</Text>
          <Text style={styles.subtitle}>
            RESULTADOS FINALES DE LA SEMANA {currentWeek}
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          <View
            style={[styles.summaryCard, { borderColor: `${brandColor}80` }]}
          >
            <View style={styles.ratingRowMain}>
              <Star size={24} color="#FFD700" fill="#FFD700" />
              <Text style={styles.summaryMainRating}>{avgRating} / 5.0</Text>
            </View>
            <Text style={styles.summaryRatingLabel}>CALIFICACIÓN PROMEDIO</Text>
          </View>

          {enableFinances && (
            <View style={styles.manualIncomesCard}>
              <View style={styles.financesHeaderRow}>
                <DollarSign size={16} color="#10B981" />
                <Text style={styles.manualIncomesTitle}>
                  REGISTRO MANUAL DE INGRESOS
                </Text>
              </View>
              <Text style={styles.manualIncomesSub}>
                INTRODUCE LAS GANANCIAS GENERADAS POR ESTE EVENTO:
              </Text>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Tv size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>NETWORK / TV:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={networkIncome}
                  onChangeText={setNetworkIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Ticket size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>ENTRADAS:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={ticketsIncome}
                  onChangeText={setTicketsIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Megaphone size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>ANUNCIOS / SPONSORS:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={adsIncome}
                  onChangeText={setAdsIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Mic size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>VENTA MERCANCÍA:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={promosIncome}
                  onChangeText={setPromosIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Briefcase size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>BONO MITB:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={mitbBonus}
                  onChangeText={setMitbBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Crown size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>BONO ROYAL RUMBLE:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={rumbleBonus}
                  onChangeText={setRumbleBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Shield size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>
                    BONO ELIMINATION CHAMBER:
                  </Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={ecBonus}
                  onChangeText={setEcBonus}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <Users size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>ROSTER VENDIDO:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
                  value={rosterSoldIncome}
                  onChangeText={setRosterSoldIncome}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.labelIconRow}>
                  <DollarSign size={14} color={baseColors.textMuted} />
                  <Text style={styles.inputLabel}>OTROS INGRESOS:</Text>
                </View>
                <TextInput
                  style={styles.inputField}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={baseColors.textMuted}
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
                    {isMatch ? "MATCH" : "PROMO"}
                  </Text>
                  <View style={styles.summaryRatingRow}>
                    <Star size={12} color="#FFD700" fill="#FFD700" />
                    <Text style={styles.summaryStars}>{segRes?.rating}</Text>
                  </View>
                </View>

                {championshipInfo && (
                  <View style={styles.summaryTitleRow}>
                    {championshipInfo.image_url ? (
                      <Image
                        source={{ uri: championshipInfo.image_url }}
                        style={styles.summaryTitleImg}
                        resizeMode="contain"
                      />
                    ) : (
                      <Trophy size={16} color="#FFD700" />
                    )}
                    <Text style={styles.summaryTitleText}>
                      {(championshipInfo.name || "CAMPEONATO").toUpperCase()}
                    </Text>
                  </View>
                )}

                {isMatch ? (
                  <View style={styles.summaryWinnerSection}>
                    <Text style={styles.summaryDetailLabel}>GANADOR:</Text>
                    {winningTeam.length > 0 ? (
                      <View style={styles.summaryWinnerAvatarsRow}>
                        {winningTeam.map((p, wIdx) => {
                          const info = getWrestlerInfo(p);
                          return (
                            <View
                              key={`sum-win-${wIdx}`}
                              style={styles.summaryWinnerItem}
                            >
                              <View style={styles.avatarMiniFrame}>
                                {info.image ? (
                                  <Image
                                    source={{ uri: info.image }}
                                    style={styles.summaryMiniAvatar}
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <Users
                                    size={12}
                                    color={baseColors.textMuted}
                                  />
                                )}
                              </View>
                              <Text style={styles.summaryWinnerName}>
                                {info.name}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={styles.highlightText}>
                        EMPATE / SIN GANADOR
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.summaryDetailText}>
                    TIPO:{" "}
                    <Text style={styles.highlightText}>
                      {(
                        seg.promo_details?.promo_types?.name || "PROMO"
                      ).toUpperCase()}
                    </Text>
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.bottomNavRow}>
          <TouchableOpacity
            style={styles.btnBackStep}
            onPress={handlePrevStep}
            activeOpacity={0.8}
          >
            <ArrowLeft size={16} color="#FFF" />
            <Text style={styles.btnBackStepText}>VOLVER</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnSaveFinal, { backgroundColor: brandColor }]}
            onPress={handleSaveAndFinish}
            disabled={submitting}
            activeOpacity={0.82}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnSaveFinalText}>FINALIZAR Y AVANZAR</Text>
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
                    <View style={styles.avatarFrameMedium}>
                      {info.image ? (
                        <Image
                          source={{ uri: info.image }}
                          style={styles.avatarImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Users size={20} color={baseColors.textMuted} />
                      )}
                    </View>
                    <Text style={styles.avatarName} numberOfLines={1}>
                      {info.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={[styles.vsCircle, { backgroundColor: brandColor }]}>
            <Text style={styles.vsText}>VS</Text>
          </View>

          <View style={styles.teamColPreview}>
            <Text style={styles.teamLabel}>BANDO 2</Text>
            <View style={styles.avatarsRow}>
              {teamsMap[teamNumbers[1]]?.map((p, i) => {
                const info = getWrestlerInfo(p);
                return (
                  <View key={`t2-${i}`} style={styles.wrestlerAvatarBox}>
                    <View style={styles.avatarFrameMedium}>
                      {info.image ? (
                        <Image
                          source={{ uri: info.image }}
                          style={styles.avatarImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Users size={20} color={baseColors.textMuted} />
                      )}
                    </View>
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
                  <View style={styles.avatarFrameMedium}>
                    {info.image ? (
                      <Image
                        source={{ uri: info.image }}
                        style={styles.avatarImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <Users size={20} color={baseColors.textMuted} />
                    )}
                  </View>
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
                  "EDITAR CARTELERA",
                  "¿DESEAS VOLVER A LA CARTELERA PARA MODIFICAR LOS SEGMENTOS?",
                  [
                    { text: "CANCELAR", style: "cancel" },
                    { text: "SÍ, VOLVER", onPress: onBackToBooking },
                  ],
                );
              }}
              activeOpacity={0.8}
            >
              <ArrowLeft size={12} color={brandColor} />
              <Text
                style={[styles.btnReturnBookingText, { color: brandColor }]}
              >
                EDITAR CARTELERA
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
          {isMatch ? "COMBATE" : "PROMO / SEGMENTO"}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {isTitleMatch && (
          <View style={styles.titleMatchCard}>
            {championshipInfo?.image_url ? (
              <Image
                source={{ uri: championshipInfo.image_url }}
                style={styles.titleChampionshipImg}
                resizeMode="contain"
              />
            ) : (
              <Trophy size={20} color="#FFD700" />
            )}
            <View>
              <Text style={styles.titleMatchText}>LUCHA POR EL CAMPEONATO</Text>
              <Text style={styles.titleMatchName}>
                {(
                  championshipInfo?.name || "CAMPEONATO EN JUEGO"
                ).toUpperCase()}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.matchupCard}>
          {stipulationImage ? (
            <View style={styles.matchupBgContainer}>
              <ImageBackground
                source={{ uri: stipulationImage }}
                style={StyleSheet.absoluteFillObject}
                imageStyle={{
                  borderRadius: 16,
                  opacity: 0.18,
                  width: "100%",
                  height: "100%",
                  resizeMode: "cover",
                }}
              />
              <View style={styles.matchupContentInner}>
                {renderCardContent()}
              </View>
            </View>
          ) : (
            <View style={styles.matchupContentInner}>
              {renderCardContent()}
            </View>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.label}>CALIFICACIÓN DEL COMBATE / SEGMENTO:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
          >
            {STAR_OPTIONS.map((star) => {
              const isSelected = res?.rating === star;
              return (
                <TouchableOpacity
                  key={`star-${star}`}
                  style={[
                    styles.starChip,
                    isSelected && {
                      backgroundColor: "#FFD700",
                      borderColor: "#FFD700",
                    },
                  ]}
                  onPress={() => handleRatingChange(currentSegment.id, star)}
                  activeOpacity={0.8}
                >
                  <Star
                    size={12}
                    color={isSelected ? "#000" : "#FFD700"}
                    fill={isSelected ? "#000" : "transparent"}
                  />
                  <Text
                    style={[
                      styles.starChipText,
                      isSelected && styles.starChipTextSelected,
                    ]}
                  >
                    {star}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {isMatch && (
          <View style={styles.sectionCard}>
            <Text style={styles.label}>SELECCIONA AL BANDO GANADOR:</Text>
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
                    activeOpacity={0.82}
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
                              <View style={styles.avatarMiniFrame}>
                                {info.image ? (
                                  <Image
                                    source={{ uri: info.image }}
                                    style={styles.winnerMiniAvatar}
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <Users
                                    size={12}
                                    color={baseColors.textMuted}
                                  />
                                )}
                              </View>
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
                    {isWinner && <CheckCircle2 size={18} color="#10B981" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {showRivalrySection && (
          <View style={styles.sectionCard}>
            <Text style={styles.label}>IMPACTO EN FEUDOS / RIVALIDADES:</Text>

            {hasExistingRivalry ? (
              activeRivalriesInSegment.map((riv) => {
                const currentEffect = res?.rivalryEffects[riv.id] || "NONE";
                return (
                  <View key={`riv-${riv.id}`} style={styles.rivalrySubBox}>
                    <Text style={styles.rivalryTitle}>
                      FEUDO ACTIVO (NIVEL {riv.level})
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.chipRow}
                    >
                      {EXISTING_RIVALRY_EFFECTS.map((eff) => {
                        const isSelected = currentEffect === eff.id;
                        return (
                          <TouchableOpacity
                            key={`eff-${eff.id}`}
                            style={[
                              styles.chip,
                              isSelected && {
                                backgroundColor: brandColor,
                                borderColor: brandColor,
                              },
                            ]}
                            onPress={() =>
                              handleRivalryEffectChange(
                                currentSegment.id,
                                riv.id,
                                eff.id,
                              )
                            }
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                isSelected && styles.chipTextSelected,
                              ]}
                            >
                              {eff.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                );
              })
            ) : (
              <View style={styles.rivalrySubBox}>
                <Text style={styles.rivalryTitle}>
                  SIN RIVALIDAD ACTIVA PREVIA
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.chipRow}
                >
                  {NEW_RIVALRY_EFFECTS.map((eff) => {
                    const currentEffect = res?.rivalryEffects["NEW"] || "NONE";
                    const isSelected = currentEffect === eff.id;
                    return (
                      <TouchableOpacity
                        key={`eff-new-${eff.id}`}
                        style={[
                          styles.chip,
                          isSelected && {
                            backgroundColor: brandColor,
                            borderColor: brandColor,
                          },
                        ]}
                        onPress={() =>
                          handleRivalryEffectChange(
                            currentSegment.id,
                            "NEW",
                            eff.id,
                          )
                        }
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            isSelected && styles.chipTextSelected,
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

      {/* Navegación Flotante Inferior */}
      <View style={styles.bottomNavRow}>
        {currentStep > 0 && (
          <TouchableOpacity
            style={styles.btnBackStep}
            onPress={handlePrevStep}
            activeOpacity={0.8}
          >
            <ArrowLeft size={16} color="#FFF" />
            <Text style={styles.btnBackStepText}>ANTERIOR</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.btnNextStep,
            { backgroundColor: brandColor, flex: currentStep > 0 ? 0.6 : 1 },
          ]}
          onPress={handleNextStep}
          activeOpacity={0.82}
        >
          <Text style={styles.btnNextStepText}>
            {currentStep < segments.length - 1 ? "SIGUIENTE" : "VER RESUMEN"}
          </Text>
          <ArrowRight size={16} color="#FFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.sm,
  },
  stepHeaderBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  stepHeaderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: spacing.xs,
  },
  btnReturnBooking: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  btnReturnBookingText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  stepIndicator: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  typeBadgeLarge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  matchBadge: { backgroundColor: "#E50914", color: "#FFFFFF" },
  promoBadge: { backgroundColor: "#007AFF", color: "#FFFFFF" },

  titleMatchCard: {
    backgroundColor: "rgba(26, 24, 16, 0.9)",
    borderWidth: 1.5,
    borderColor: "#FFD700",
    padding: spacing.sm + 2,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: spacing.md,
  },
  titleChampionshipImg: { width: 38, height: 38 },
  titleMatchText: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
  },
  titleMatchName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
    letterSpacing: 0.8,
  },

  /* MATCHUP CON FONDO EN CAPA ABSOLUTA */
  matchupCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  matchupBgContainer: {
    position: "relative",
    width: "100%",
  },
  matchupContentInner: {
    padding: spacing.md,
    width: "100%",
    alignItems: "center",
  },
  matchupInner: {
    width: "100%",
    alignItems: "center",
  },

  vsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  teamColPreview: { flex: 1, alignItems: "center" },
  teamLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs,
    letterSpacing: 1,
  },
  avatarsRow: { flexDirection: "row", gap: 6, justifyContent: "center" },
  avatarsRowMulti: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    flexWrap: "wrap",
  },
  wrestlerAvatarBox: { alignItems: "center", width: 64 },
  avatarFrameMedium: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarName: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  vsCircle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: spacing.xs,
  },
  vsText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1,
  },
  singleTeamPreview: { alignItems: "center", width: "100%" },
  formatSubtitle: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    marginTop: spacing.md,
    letterSpacing: 1,
  },
  sectionCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  label: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.xs + 2,
    letterSpacing: 1,
  },
  chipRow: { marginBottom: 4 },
  starChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 6,
  },
  starChipText: {
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    fontSize: 11,
  },
  starChipTextSelected: { color: "#000000" },

  winnerRow: { gap: 8 },
  winnerBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    padding: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  winnerBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  winnerBtnContent: { flex: 1 },
  winnerBandoTag: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: 4,
    letterSpacing: 0.8,
  },
  winnerAvatarsRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
  winnerAvatarItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  avatarMiniFrame: {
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
  winnerMiniAvatar: {
    width: "100%",
    height: "100%",
  },
  winnerBtnText: {
    color: baseColors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  winnerBtnTextActive: { color: "#FFFFFF" },

  rivalrySubBox: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.sm,
    borderRadius: 10,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  rivalryTitle: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: 6,
    letterSpacing: 0.8,
  },
  chip: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  chipText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  chipTextSelected: { color: "#FFFFFF" },

  bottomNavRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: "rgba(18, 18, 18, 0.95)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    gap: spacing.sm,
  },
  btnBackStep: {
    flex: 0.4,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    flexDirection: "row",
    gap: 6,
  },
  btnBackStepText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
  btnNextStep: {
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  btnNextStepText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },

  headerTitleBox: { marginBottom: spacing.md },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  subtitle: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginTop: 4,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  summaryCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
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
  ratingRowMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryMainRating: {
    color: "#FFD700",
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  summaryRatingLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginTop: 4,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  manualIncomesCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(16, 185, 129, 0.4)",
  },
  financesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  manualIncomesTitle: {
    color: "#10B981",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs + 1,
    letterSpacing: 1.2,
  },
  manualIncomesSub: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginBottom: spacing.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  inputRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs + 4,
  },
  labelIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  inputLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  inputField: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    width: 110,
    textAlign: "right",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  summaryItemBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    marginBottom: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: "#E50914",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  summaryItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  summaryIndex: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
  },
  summaryRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
  },
  summaryStars: {
    color: "#FFD700",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 4,
  },
  summaryTitleImg: { width: 24, height: 24 },
  summaryTitleText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  summaryDetailText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  summaryWinnerSection: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryDetailLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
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
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  summaryMiniAvatar: {
    width: "100%",
    height: "100%",
  },
  summaryWinnerName: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  highlightText: { color: "#FFFFFF", fontWeight: typography.weights.heavy },
  btnSaveFinal: {
    flex: 0.6,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSaveFinalText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
});
