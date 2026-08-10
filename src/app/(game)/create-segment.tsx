import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  Switch,
  Image,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Users,
  Mic,
  Trophy,
  Shield,
  Search,
  CheckSquare,
  Square,
  ChevronDown,
  Trash2,
  Plus,
} from "lucide-react-native";
import { supabase } from "../../lib/supabase";
import {
  bookingService,
  PromoType,
  MatchFormat,
  Stipulation,
  BookingSegment,
} from "../../services/bookingService";
import { gameService, SaveRosterItem } from "../../services/gameService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function CreateSegmentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const currentWeek = Number(params.currentWeek || 1);
  const segmentId = params.segmentId as string | undefined;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

  const isEditing = !!segmentId;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [enableFinances, setEnableFinances] = useState(false);
  const [currentBudget, setCurrentBudget] = useState(0);

  const [weekSegments, setWeekSegments] = useState<BookingSegment[]>([]);
  const [roster, setRoster] = useState<SaveRosterItem[]>([]);
  const [titles, setTitles] = useState<any[]>([]);
  const [rivalries, setRivalries] = useState<any[]>([]);
  const [promoTypes, setPromoTypes] = useState<PromoType[]>([]);
  const [matchFormats, setMatchFormats] = useState<MatchFormat[]>([]);
  const [stipulations, setStipulations] = useState<Stipulation[]>([]);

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

  const [hasInterference, setHasInterference] = useState(false);

  const [participantsByTeam, setParticipantsByTeam] = useState<{
    [key: number]: string[];
  }>({});

  const [searchQuery, setSearchQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState<"ALL" | "MALE" | "FEMALE">(
    "ALL",
  );

  // Bottom Sheets para selecciones
  const [showFormatPicker, setShowFormatPicker] = useState(false);
  const [showStipulationPicker, setShowStipulationPicker] = useState(false);
  const [showPromoTypePicker, setShowPromoTypePicker] = useState(false);
  const [wrestlerPickerTeam, setWrestlerPickerTeam] = useState<number | null>(
    null,
  );

  useEffect(() => {
    async function loadData() {
      if (!saveId) return;
      try {
        setLoading(true);

        const { data: saveFile } = await supabase
          .from("save_files")
          .select("enable_finances, current_budget")
          .eq("id", saveId)
          .single();

        if (saveFile) {
          setEnableFinances(!!saveFile.enable_finances);
          setCurrentBudget(Number(saveFile.current_budget || 0));
        }

        const { data: titlesData } = await supabase
          .from("save_titles")
          .select(
            `
            id,
            holder_id,
            holder_2_id,
            championships ( id, name, image_url, type, gender )
          `,
          )
          .eq("save_file_id", saveId);

        setTitles(titlesData || []);

        const { data: rivalriesData } = await supabase
          .from("rivalries")
          .select(
            `
            id,
            type,
            level,
            is_active,
            participants:rivalry_participants (
              id,
              roster_id,
              side,
              roster:roster_id (
                id,
                wrestlers ( id, name, image_url )
              )
            )
          `,
          )
          .eq("save_file_id", saveId)
          .eq("is_active", true);

        setRivalries(rivalriesData || []);

        const [catalogs, rosterData, existingSegments] = await Promise.all([
          bookingService.getBookingCatalogs(),
          gameService.getSaveRoster(saveId),
          bookingService.getWeekSegments(saveId, currentWeek),
        ]);

        setPromoTypes(catalogs.promoTypes || []);
        setMatchFormats(catalogs.matchFormats || []);
        setStipulations(catalogs.stipulations || []);
        setRoster(rosterData.filter((r) => r.status === "active"));
        setWeekSegments(existingSegments || []);

        if (segmentId) {
          const existingSegment =
            await bookingService.getSegmentById(segmentId);
          if (existingSegment) {
            setSegmentType(existingSegment.type);
            setSelectedRivalryId(existingSegment.rivalry_id || null);

            if (
              existingSegment.type === "MATCH" &&
              existingSegment.match_details
            ) {
              setSelectedFormat(
                existingSegment.match_details.match_format_id || "1v1",
              );
              setSelectedStipulation(
                existingSegment.match_details.stipulation_id || "normal",
              );
              setIsTitleMatch(
                existingSegment.match_details.is_title_match || false,
              );
              setSelectedTitleId(
                existingSegment.match_details.title_id || null,
              );
              setHasInterference(
                !!existingSegment.match_details.has_interference,
              );
            } else if (existingSegment.promo_details) {
              setSelectedPromoType(
                existingSegment.promo_details.promo_type_id || "self_promo",
              );
              setHasInterference(false);
            }

            const teamMap: { [key: number]: string[] } = {};
            existingSegment.participants?.forEach((p) => {
              if (!teamMap[p.team_number]) teamMap[p.team_number] = [];
              teamMap[p.team_number].push(p.wrestler_id);
            });
            setParticipantsByTeam(teamMap);
          }
        }
      } catch (error: any) {
        Alert.alert("Error", "No se pudieron cargar las opciones.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [saveId, currentWeek, segmentId]);

  const activeMatchesCount = weekSegments.filter(
    (s) => s.type === "MATCH" && s.id !== segmentId,
  ).length;
  const activePromosCount = weekSegments.filter(
    (s) => s.type === "PROMO" && s.id !== segmentId,
  ).length;

  const MAX_MATCHES = 5;
  const MAX_PROMOS = 4;

  const currentFormatObj = matchFormats.find(
    (f) =>
      f.id === selectedFormat ||
      f.id.toLowerCase() === selectedFormat.toLowerCase(),
  );

  const currentStipulationObj = stipulations.find(
    (s) =>
      s.id === selectedStipulation ||
      s.id.toLowerCase() === selectedStipulation.toLowerCase(),
  );

  const currentPromoObj = promoTypes.find(
    (p) =>
      p.id === selectedPromoType ||
      p.id.toLowerCase() === selectedPromoType.toLowerCase(),
  );

  const stipulationCost = Number(currentStipulationObj?.cost || 0);
  const promoCost = Number(currentPromoObj?.cost || 0);
  const interferenceCost =
    segmentType === "MATCH" && hasInterference ? 2000 : 0;

  const totalCost =
    (segmentType === "MATCH" ? stipulationCost : promoCost) + interferenceCost;

  const teamSizes = currentFormatObj?.team_sizes || [1, 1];
  const isTagMatch = teamSizes.some((size) => size > 1);

  const isVsPromo =
    currentPromoObj?.is_vs ||
    selectedPromoType.toLowerCase().includes("vs") ||
    selectedPromoType.toLowerCase().includes("call_out") ||
    selectedPromoType.toLowerCase().includes("confrontation");

  const selectedRosterIds = Object.values(participantsByTeam).flat();
  const selectedWrestlers = roster.filter((r) =>
    selectedRosterIds.includes(r.id),
  );

  const filteredRoster = roster.filter((item) => {
    const wrestlerName = item.wrestlers?.name || "";
    const wrestlerGender = (item.wrestlers?.gender || "").toUpperCase();

    const matchesSearch = wrestlerName
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesGender =
      genderFilter === "ALL" || wrestlerGender === genderFilter.toUpperCase();

    return matchesSearch && matchesGender;
  });

  const handleAssignWrestler = (teamNum: number, rosterId: string) => {
    setParticipantsByTeam((prev) => {
      const cleanedPrev: { [key: number]: string[] } = {};
      Object.keys(prev).forEach((key) => {
        const k = Number(key);
        cleanedPrev[k] = (prev[k] || []).filter((id) => id !== rosterId);
      });

      let newParticipants = {
        ...cleanedPrev,
        [teamNum]: [...(cleanedPrev[teamNum] || []), rosterId],
      };

      const shouldAutoSelectRival =
        segmentType === "MATCH" || (segmentType === "PROMO" && isVsPromo);

      if (shouldAutoSelectRival && teamNum === 1) {
        const activeRivalry = rivalries.find((r) =>
          r.participants?.some(
            (p: any) => (p.roster_id || p.wrestler_id) === rosterId,
          ),
        );

        if (activeRivalry && activeRivalry.participants) {
          const myParticipant = activeRivalry.participants.find(
            (p: any) => (p.roster_id || p.wrestler_id) === rosterId,
          );

          if (myParticipant) {
            const mySide = myParticipant.side;

            const myTeamIds = activeRivalry.participants
              .filter((p: any) => p.side === mySide)
              .map((p: any) => p.roster_id || p.wrestler_id)
              .filter(Boolean);

            const rivalTeamIds = activeRivalry.participants
              .filter((p: any) => p.side !== mySide)
              .map((p: any) => p.roster_id || p.wrestler_id)
              .filter(Boolean);

            const team1Max = teamSizes[0] || 1;
            const team2Max = teamSizes[1] || 1;

            newParticipants = {
              ...newParticipants,
              1: myTeamIds.slice(0, team1Max),
              2: rivalTeamIds.slice(0, team2Max),
            };

            setSelectedRivalryId(activeRivalry.id);
          }
        }
      }

      return newParticipants;
    });

    setWrestlerPickerTeam(null);
  };

  const handleRemoveWrestler = (teamNum: number, rosterId: string) => {
    setParticipantsByTeam((prev) => ({
      ...prev,
      [teamNum]: (prev[teamNum] || []).filter((id) => id !== rosterId),
    }));
  };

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

  const handleSave = async () => {
    try {
      if (!isEditing) {
        if (segmentType === "MATCH" && activeMatchesCount >= MAX_MATCHES) {
          Alert.alert(
            "LÍMITE ALCANZADO",
            "YA HAS PROGRAMADO EL MÁXIMO DE 5 LUCHAS PARA ESTE SHOW.",
          );
          return;
        }
        if (segmentType === "PROMO" && activePromosCount >= MAX_PROMOS) {
          Alert.alert(
            "LÍMITE ALCANZADO",
            "YA HAS PROGRAMADO EL MÁXIMO DE 4 PROMOS PARA ESTE SHOW.",
          );
          return;
        }
      }

      const flatParticipants: { wrestlerId: string; teamNumber: number }[] = [];
      Object.keys(participantsByTeam).forEach((teamKey) => {
        const teamNum = Number(teamKey);
        (participantsByTeam[teamNum] || []).forEach((wrestlerId) => {
          flatParticipants.push({ wrestlerId, teamNumber: teamNum });
        });
      });

      if (flatParticipants.length === 0) {
        Alert.alert("ATENCIÓN", "DEBES SELECCIONAR AL MENOS UN LUCHADOR.");
        return;
      }

      if (segmentType === "MATCH" && isTitleMatch && !selectedTitleId) {
        Alert.alert(
          "ATENCIÓN",
          "DEBES SELECCIONAR QUÉ CAMPEONATO ESTARÁ EN JUEGO.",
        );
        return;
      }

      if (enableFinances && totalCost > currentBudget) {
        Alert.alert(
          "FONDOS INSUFICIENTES",
          `ESTE SEGMENTO CUESTA $${totalCost.toLocaleString()} Y TU PRESUPUESTO ACTUAL ES DE $${currentBudget.toLocaleString()}.`,
        );
        return;
      }

      setSubmitting(true);

      if (isEditing && segmentId) {
        if (segmentType === "MATCH") {
          await bookingService.updateMatchSegment(segmentId, {
            matchFormatId: selectedFormat,
            stipulationId: selectedStipulation,
            isTitleMatch: isTitleMatch,
            titleId: isTitleMatch ? selectedTitleId : null,
            rivalryId: selectedRivalryId,
            has_interference: hasInterference,
            participants: flatParticipants,
          });
        } else {
          await bookingService.updatePromoSegment(segmentId, {
            promoTypeId: selectedPromoType,
            rivalryId: selectedRivalryId,
            participants: flatParticipants,
          });
        }
      } else {
        const nextOrder = weekSegments.length + 1;

        if (segmentType === "MATCH") {
          await bookingService.createMatchSegment({
            gameId: saveId,
            weekNumber: currentWeek,
            segmentOrder: nextOrder,
            matchFormatId: selectedFormat,
            stipulationId: selectedStipulation,
            isTitleMatch: isTitleMatch,
            titleId: isTitleMatch ? selectedTitleId : null,
            rivalryId: selectedRivalryId,
            has_interference: hasInterference,
            participants: flatParticipants,
          });
        } else {
          await bookingService.createPromoSegment({
            gameId: saveId,
            weekNumber: currentWeek,
            segmentOrder: nextOrder,
            promoTypeId: selectedPromoType,
            rivalryId: selectedRivalryId,
            participants: flatParticipants,
          });
        }
      }

      router.back();
    } catch (error: any) {
      Alert.alert("Error", error.message || "No se pudo guardar el segmento.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStipulations = stipulations.filter(
    (s) => !s.allowed_formats || s.allowed_formats.includes(selectedFormat),
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO OPCIONES...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER SUPERIOR */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.btnBack}
          activeOpacity={0.8}
        >
          <ArrowLeft size={16} color={brandColor} />
          <Text style={[styles.btnBackText, { color: brandColor }]}>
            CANCELAR
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? "EDITAR SEGMENTO" : "NUEVO SEGMENTO"}
        </Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* TAB SELECTOR */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "MATCH" && { backgroundColor: brandColor },
              activeMatchesCount >= MAX_MATCHES &&
                !isEditing &&
                styles.tabButtonDisabled,
            ]}
            onPress={() => {
              if (activeMatchesCount >= MAX_MATCHES && !isEditing) {
                Alert.alert(
                  "LÍMITE ALCANZADO",
                  "YA TIENES 5 LUCHAS PROGRAMADAS.",
                );
                return;
              }
              setSegmentType("MATCH");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
            }}
            activeOpacity={0.8}
          >
            <Users size={16} color="#FFF" />
            <Text style={styles.tabText}>
              LUCHA ({activeMatchesCount}/{MAX_MATCHES})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "PROMO" && { backgroundColor: brandColor },
              activePromosCount >= MAX_PROMOS &&
                !isEditing &&
                styles.tabButtonDisabled,
            ]}
            onPress={() => {
              if (activePromosCount >= MAX_PROMOS && !isEditing) {
                Alert.alert(
                  "LÍMITE ALCANZADO",
                  "YA TIENES 4 PROMOS PROGRAMADAS.",
                );
                return;
              }
              setSegmentType("PROMO");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
              setHasInterference(false);
            }}
            activeOpacity={0.8}
          >
            <Mic size={16} color="#FFF" />
            <Text style={styles.tabText}>
              PROMO ({activePromosCount}/{MAX_PROMOS})
            </Text>
          </TouchableOpacity>
        </View>

        {/* CONTENEDOR PRINCIPAL */}
        {segmentType === "MATCH" ? (
          <View style={styles.cardSection}>
            <Text style={styles.sectionLabel}>FORMATO DE LUCHA:</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowFormatPicker(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.selectButtonText}>
                {(
                  currentFormatObj?.name || "SELECCIONAR FORMATO"
                ).toUpperCase()}
              </Text>
              <ChevronDown size={16} color={baseColors.textMuted} />
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>ESTIPULACIÓN:</Text>
            <TouchableOpacity
              style={styles.selectButtonStipulation}
              onPress={() => setShowStipulationPicker(true)}
              activeOpacity={0.8}
            >
              {currentStipulationObj?.image_url && (
                <Image
                  source={{ uri: currentStipulationObj.image_url }}
                  style={styles.stipulationThumb}
                  resizeMode="cover"
                />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.selectButtonText}>
                  {(
                    currentStipulationObj?.name || "SELECCIONAR ESTIPULACIÓN"
                  ).toUpperCase()}
                </Text>
                {enableFinances && stipulationCost > 0 && (
                  <Text style={styles.stipCostText}>${stipulationCost}</Text>
                )}
              </View>
              <ChevronDown size={16} color={baseColors.textMuted} />
            </TouchableOpacity>

            {/* SWITCH LUCHA DE CAMPEONATO */}
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>LUCHA POR CAMPEONATO</Text>
              <Switch
                value={isTitleMatch}
                onValueChange={(val) => {
                  setIsTitleMatch(val);
                  if (!val) setSelectedTitleId(null);
                }}
                trackColor={{
                  false: "rgba(255, 255, 255, 0.12)",
                  true: brandColor,
                }}
                thumbColor={isTitleMatch ? "#FFF" : "#888"}
              />
            </View>

            {/* SELECCIÓN DE CAMPEONATO */}
            {isTitleMatch && (
              <View style={styles.titleContainer}>
                <Text style={styles.sectionLabel}>CAMPEONATO EN JUEGO:</Text>
                {availableTitles.length === 0 ? (
                  <Text style={styles.noDataText}>
                    NO HAY CAMPEONATOS ELEGIBLES (
                    {isTagMatch ? "PAREJAS" : "INDIVIDUAL"}).
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipRow}
                  >
                    {availableTitles.map((t) => {
                      const titleName = (
                        t.championships?.name || "CAMPEONATO"
                      ).toUpperCase();
                      const titleImage = t.championships?.image_url;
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
                            styles.chipTitleCard,
                            isSelected && {
                              backgroundColor: "rgba(255, 215, 0, 0.2)",
                              borderColor: "#FFD700",
                            },
                          ]}
                          onPress={() => setSelectedTitleId(t.id)}
                          activeOpacity={0.8}
                        >
                          {titleImage ? (
                            <Image
                              source={{ uri: titleImage }}
                              style={styles.chipTitleImg}
                              resizeMode="contain"
                            />
                          ) : (
                            <Trophy size={18} color="#FFD700" />
                          )}
                          <View>
                            <Text style={styles.chipText}>{titleName}</Text>
                            <Text style={styles.chipSubText}>
                              {isHeld ? "DEFENSA" : "VACANTE"}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            {/* SWITCH INTERFERENCIA */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchLabel}>ORDENAR INTERFERENCIA</Text>
                {enableFinances && (
                  <Text style={styles.switchSubLabel}>
                    COSTO EXTRA: +$2,000
                  </Text>
                )}
              </View>
              <Switch
                value={hasInterference}
                onValueChange={setHasInterference}
                trackColor={{
                  false: "rgba(255, 255, 255, 0.12)",
                  true: "#FFD700",
                }}
                thumbColor={hasInterference ? "#FFF" : "#888"}
              />
            </View>
          </View>
        ) : (
          <View style={styles.cardSection}>
            <Text style={styles.sectionLabel}>TIPO DE PROMO:</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowPromoTypePicker(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.selectButtonText}>
                {(
                  currentPromoObj?.name || "SELECCIONAR TIPO DE PROMO"
                ).toUpperCase()}
                {enableFinances && promoCost > 0 ? ` ($${promoCost})` : ""}
              </Text>
              <ChevronDown size={16} color={baseColors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* SECCIÓN DE PARTICIPANTES */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>PARTICIPANTES</Text>

          {(segmentType === "MATCH" ? teamSizes : isVsPromo ? [1, 1] : [1]).map(
            (size, index) => {
              const teamNum = index + 1;
              const currentTeamIds = participantsByTeam[teamNum] || [];

              return (
                <View key={`team-box-${teamNum}`} style={styles.teamBox}>
                  <Text style={[styles.teamBoxTitle, { color: brandColor }]}>
                    {segmentType === "PROMO" && isVsPromo
                      ? teamNum === 1
                        ? "BANDO 1 (DESAFIANTE)"
                        : "BANDO 2 (DESAFIADO)"
                      : `BANDO ${teamNum} (${currentTeamIds.length}/${size})`}
                  </Text>

                  {currentTeamIds.map((rosterId) => {
                    const wrestlerItem = roster.find((r) => r.id === rosterId);
                    const wrestlerImg = wrestlerItem?.wrestlers?.image_url;

                    return (
                      <View
                        key={`assigned-${rosterId}`}
                        style={styles.assignedCard}
                      >
                        <View style={styles.assignedLeft}>
                          <View style={styles.assignedAvatarFrame}>
                            {wrestlerImg ? (
                              <Image
                                source={{ uri: wrestlerImg }}
                                style={styles.assignedAvatar}
                                resizeMode="cover"
                              />
                            ) : (
                              <Users size={16} color={baseColors.textMuted} />
                            )}
                          </View>
                          <Text style={styles.assignedName}>
                            {(
                              wrestlerItem?.wrestlers?.name || "LUCHADOR"
                            ).toUpperCase()}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.btnRemove}
                          onPress={() =>
                            handleRemoveWrestler(teamNum, rosterId)
                          }
                          activeOpacity={0.8}
                        >
                          <Trash2 size={14} color="#E50914" />
                          <Text style={styles.btnRemoveText}>QUITAR</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}

                  {currentTeamIds.length < size && (
                    <TouchableOpacity
                      style={styles.btnAddWrestler}
                      onPress={() => {
                        setSearchQuery("");
                        setWrestlerPickerTeam(teamNum);
                      }}
                      activeOpacity={0.8}
                    >
                      <Plus size={16} color={brandColor} />
                      <Text
                        style={[
                          styles.btnAddWrestlerText,
                          { color: brandColor },
                        ]}
                      >
                        SELECCIONAR LUCHADOR ({currentTeamIds.length}/{size})
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            },
          )}
        </View>

        {/* RESUMEN DE COSTO FINANCIERO */}
        {enableFinances && (
          <View style={styles.financeCard}>
            <Text style={styles.financeTitle}>RESUMEN DEL COSTO</Text>
            <View style={styles.financeRow}>
              <Text style={styles.financeTextLabel}>COSTO SEGMENTO:</Text>
              <Text style={styles.financeTextVal}>
                ${totalCost.toLocaleString()}
              </Text>
            </View>
            <View style={styles.financeRow}>
              <Text style={styles.financeTextLabel}>PRESUPUESTO RESTANTE:</Text>
              <Text style={styles.financeTextVal}>
                ${(currentBudget - totalCost).toLocaleString()}
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btnSave, { backgroundColor: brandColor }]}
          onPress={handleSave}
          disabled={submitting}
          activeOpacity={0.82}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnSaveText}>
              {isEditing ? "ACTUALIZAR SEGMENTO" : "GUARDAR SEGMENTO"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* ==================== BOTTOM SHEETS REEMPLAZANDO MODALES ==================== */}

      {/* CUSTOM BOTTOM SHEET BUSCADOR DE LUCHADORES */}
      <CustomBottomSheet
        visible={wrestlerPickerTeam !== null}
        onClose={() => setWrestlerPickerTeam(null)}
      >
        <Text style={styles.pickerTitle}>
          SELECCIONAR LUCHADOR (BANDO {wrestlerPickerTeam})
        </Text>

        <View style={styles.searchWrapper}>
          <Search size={16} color={baseColors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="ESCRIBE EL NOMBRE..."
            placeholderTextColor={baseColors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.genderRow}>
          {(["ALL", "MALE", "FEMALE"] as const).map((g) => (
            <TouchableOpacity
              key={`g-${g}`}
              style={[
                styles.genderChip,
                genderFilter === g && {
                  backgroundColor: brandColor,
                  borderColor: brandColor,
                },
              ]}
              onPress={() => setGenderFilter(g)}
              activeOpacity={0.8}
            >
              <Text style={styles.genderText}>
                {g === "ALL" ? "TODOS" : g === "MALE" ? "HOMBRES" : "MUJERES"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={{ maxHeight: 320 }}>
          {filteredRoster.map((item) => {
            const isSelected = selectedRosterIds.includes(item.id);
            const wrestlerImg = item.wrestlers?.image_url;

            return (
              <TouchableOpacity
                key={`picker-item-${item.id}`}
                style={[
                  styles.pickerWrestlerItem,
                  isSelected && styles.pickerWrestlerDisabled,
                ]}
                disabled={isSelected}
                onPress={() =>
                  wrestlerPickerTeam &&
                  handleAssignWrestler(wrestlerPickerTeam, item.id)
                }
                activeOpacity={0.8}
              >
                <View style={styles.pickerLeft}>
                  <View style={styles.pickerAvatarFrame}>
                    {wrestlerImg ? (
                      <Image
                        source={{ uri: wrestlerImg }}
                        style={styles.pickerAvatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <Users size={16} color={baseColors.textMuted} />
                    )}
                  </View>
                  <Text style={styles.pickerWrestlerName}>
                    {(item.wrestlers?.name || "DESCONOCIDO").toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.pickerWrestlerStatus}>
                  {isSelected ? "ASIGNADO" : "SELECCIONAR"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          onPress={() => setWrestlerPickerTeam(null)}
          style={styles.btnClosePicker}
          activeOpacity={0.82}
        >
          <Text style={styles.btnClosePickerText}>CANCELAR</Text>
        </TouchableOpacity>
      </CustomBottomSheet>

      {/* CUSTOM BOTTOM SHEET FORMATO DE LUCHA */}
      <CustomBottomSheet
        visible={showFormatPicker}
        onClose={() => setShowFormatPicker(false)}
      >
        <Text style={styles.pickerTitle}>SELECCIONAR FORMATO</Text>
        <ScrollView style={{ maxHeight: 300 }}>
          {matchFormats.map((f) => (
            <TouchableOpacity
              key={f.id}
              style={styles.pickerItem}
              onPress={() => {
                setSelectedFormat(f.id);
                setParticipantsByTeam({});
                setShowFormatPicker(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.pickerItemText}>{f.name.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity
          onPress={() => setShowFormatPicker(false)}
          style={styles.btnClosePicker}
          activeOpacity={0.82}
        >
          <Text style={styles.btnClosePickerText}>CERRAR</Text>
        </TouchableOpacity>
      </CustomBottomSheet>

      {/* CUSTOM BOTTOM SHEET ESTIPULACIÓN */}
      <CustomBottomSheet
        visible={showStipulationPicker}
        onClose={() => setShowStipulationPicker(false)}
      >
        <Text style={styles.pickerTitle}>SELECCIONAR ESTIPULACIÓN</Text>
        <ScrollView style={{ maxHeight: 350 }}>
          {filteredStipulations.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.pickerStipulationItem}
              onPress={() => {
                setSelectedStipulation(s.id);
                setShowStipulationPicker(false);
              }}
              activeOpacity={0.8}
            >
              {s.image_url ? (
                <Image
                  source={{ uri: s.image_url }}
                  style={styles.pickerStipThumb}
                  resizeMode="cover"
                />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerItemText}>
                  {s.name.toUpperCase()}
                </Text>
                {enableFinances && Number(s.cost) > 0 && (
                  <Text style={styles.pickerCostText}>COSTO: ${s.cost}</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity
          onPress={() => setShowStipulationPicker(false)}
          style={styles.btnClosePicker}
          activeOpacity={0.82}
        >
          <Text style={styles.btnClosePickerText}>CERRAR</Text>
        </TouchableOpacity>
      </CustomBottomSheet>

      {/* CUSTOM BOTTOM SHEET PROMO */}
      <CustomBottomSheet
        visible={showPromoTypePicker}
        onClose={() => setShowPromoTypePicker(false)}
      >
        <Text style={styles.pickerTitle}>TIPO DE PROMO</Text>
        <ScrollView style={{ maxHeight: 300 }}>
          {promoTypes.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.pickerItem}
              onPress={() => {
                setSelectedPromoType(p.id);
                setParticipantsByTeam({});
                setShowPromoTypePicker(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.pickerItemText}>
                {p.name.toUpperCase()}{" "}
                {enableFinances && Number(p.cost) > 0 ? `($${p.cost})` : ""}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity
          onPress={() => setShowPromoTypePicker(false)}
          style={styles.btnClosePicker}
          activeOpacity={0.82}
        >
          <Text style={styles.btnClosePickerText}>CERRAR</Text>
        </TouchableOpacity>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  btnBack: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  btnBackText: {
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  scrollContent: {
    paddingBottom: spacing.xl + 30,
  },

  /* TABS */
  tabRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  tabButton: {
    flex: 0.5,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  tabButtonDisabled: {
    opacity: 0.4,
  },
  tabText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1,
  },

  /* CARDS Y CONTENEDORES */
  cardSection: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginTop: spacing.xs,
    marginBottom: 6,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* BOTONES DE SELECCIÓN */
  selectButton: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  selectButtonStipulation: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    gap: 12,
  },
  stipulationThumb: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  stipCostText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  selectButtonText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  /* SWITCHES */
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  switchLabel: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.8,
  },
  switchSubLabel: {
    color: "#FFD700",
    fontSize: 9,
    marginTop: 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },

  /* CHIPS TÍTULO */
  chipRow: {
    marginBottom: spacing.xs,
  },
  chipTitleCard: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  chipTitleImg: {
    width: 32,
    height: 32,
  },
  chipText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  chipSubText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
  },
  titleContainer: {
    backgroundColor: "rgba(26, 24, 16, 0.9)",
    padding: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#FFD700",
    marginTop: spacing.sm,
  },
  noDataText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontStyle: "italic",
    letterSpacing: 0.5,
  },

  /* BANDOS Y PARTICIPANTES */
  teamBox: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    padding: spacing.sm + 2,
    borderRadius: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  teamBoxTitle: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.sm,
    letterSpacing: 1,
  },
  assignedCard: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    padding: spacing.sm,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  assignedLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  assignedAvatarFrame: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  assignedAvatar: {
    width: "100%",
    height: "100%",
  },
  assignedName: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.6,
  },
  btnRemove: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  btnRemoveText: {
    color: "#E50914",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  btnAddWrestler: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
  },
  btnAddWrestlerText: {
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
  },

  /* COSTOS FINANCIEROS */
  financeCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: "#10B981",
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  financeTitle: {
    color: "#10B981",
    fontWeight: typography.weights.heavy,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 6,
  },
  financeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  financeTextLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
  },
  financeTextVal: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },

  /* BOTÓN GUARDAR */
  btnSave: {
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
  },
  btnSaveText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.5,
  },

  /* LISTAS INTERNAS DENTRO DE BOTTOM SHEETS */
  pickerTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.md,
    textAlign: "center",
    letterSpacing: 1.5,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    paddingVertical: 10,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  genderRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
    gap: 6,
  },
  genderChip: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  genderText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  pickerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  pickerStipulationItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pickerStipThumb: {
    width: 50,
    height: 38,
    borderRadius: 6,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  pickerCostText: {
    color: "#FFD700",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },
  pickerItemText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  pickerWrestlerItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pickerAvatarFrame: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerAvatar: {
    width: "100%",
    height: "100%",
  },
  pickerWrestlerDisabled: {
    opacity: 0.35,
  },
  pickerWrestlerName: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.6,
  },
  pickerWrestlerStatus: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  btnClosePicker: {
    marginTop: spacing.md,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnClosePickerText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.5,
  },
});
