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
  Modal,
  Image,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { supabase } from "../../lib/supabase";
import {
  bookingService,
  PromoType,
  MatchFormat,
  Stipulation,
  BookingSegment,
} from "../../services/bookingService";
import { gameService, SaveRosterItem } from "../../services/gameService";

export default function CreateSegmentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const currentWeek = Number(params.currentWeek || 1);
  const segmentId = params.segmentId as string | undefined;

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

        // 🏆 Cargar títulos incluyendo la image_url de la tabla championships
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

        setPromoTypes(catalogs.promoTypes);
        setMatchFormats(catalogs.matchFormats);
        setStipulations(catalogs.stipulations);
        setRoster(rosterData.filter((r) => r.status === "active"));
        setWeekSegments(existingSegments);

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

      // Permitir autocompletado en Luchas (1v1 o Tag) y Promos Versus
      const shouldAutoSelectRival =
        segmentType === "MATCH" || (segmentType === "PROMO" && isVsPromo);

      if (shouldAutoSelectRival && teamNum === 1) {
        // Buscar si el luchador seleccionado está en una rivalidad activa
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

            // Integrantes de MI bando (Compañeros Tag Team / Pareja)
            const myTeamIds = activeRivalry.participants
              .filter((p: any) => p.side === mySide)
              .map((p: any) => p.roster_id || p.wrestler_id)
              .filter(Boolean);

            // Integrantes del BANDO RIVAL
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
            "Límite Alcanzado 🚨",
            "Ya has programado el máximo de 5 luchas para este show.",
          );
          return;
        }
        if (segmentType === "PROMO" && activePromosCount >= MAX_PROMOS) {
          Alert.alert(
            "Límite Alcanzado 🚨",
            "Ya has programado el máximo de 4 promos para este show.",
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
        Alert.alert("Atención", "Debes seleccionar al menos un luchador.");
        return;
      }

      if (segmentType === "MATCH" && isTitleMatch && !selectedTitleId) {
        Alert.alert(
          "Atención",
          "Debes seleccionar qué campeonato estará en juego.",
        );
        return;
      }

      if (enableFinances && totalCost > currentBudget) {
        Alert.alert(
          "Fondos Insuficientes 💸",
          `Este segmento cuesta $${totalCost.toLocaleString()} y tu presupuesto actual es de $${currentBudget.toLocaleString()}.`,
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
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 10 }}>
          Cargando Opciones...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnBack}>
          <Text style={styles.btnBackText}>← Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? "Editar Segmento ✏️" : "Nuevo Segmento"}
        </Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "MATCH" && styles.tabButtonActive,
              activeMatchesCount >= MAX_MATCHES &&
                !isEditing &&
                styles.tabButtonDisabled,
            ]}
            onPress={() => {
              if (activeMatchesCount >= MAX_MATCHES && !isEditing) {
                Alert.alert(
                  "Límite Alcanzado",
                  "Ya tienes 5 luchas programadas.",
                );
                return;
              }
              setSegmentType("MATCH");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
            }}
          >
            <Text style={styles.tabText}>
              🤼 LUCHA ({activeMatchesCount}/{MAX_MATCHES})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              segmentType === "PROMO" && styles.tabButtonActive,
              activePromosCount >= MAX_PROMOS &&
                !isEditing &&
                styles.tabButtonDisabled,
            ]}
            onPress={() => {
              if (activePromosCount >= MAX_PROMOS && !isEditing) {
                Alert.alert(
                  "Límite Alcanzado",
                  "Ya tienes 4 promos programadas.",
                );
                return;
              }
              setSegmentType("PROMO");
              setParticipantsByTeam({});
              setSelectedTitleId(null);
              setSelectedRivalryId(null);
              setHasInterference(false);
            }}
          >
            <Text style={styles.tabText}>
              🎤 PROMO ({activePromosCount}/{MAX_PROMOS})
            </Text>
          </TouchableOpacity>
        </View>

        {segmentType === "MATCH" ? (
          <View style={styles.cardSection}>
            <Text style={styles.sectionLabel}>Formato de Lucha:</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowFormatPicker(true)}
            >
              <Text style={styles.selectButtonText}>
                {currentFormatObj?.name || "Seleccionar Formato"}
              </Text>
              <Text style={styles.selectArrow}>▼</Text>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>Estipulación:</Text>
            <TouchableOpacity
              style={styles.selectButtonStipulation}
              onPress={() => setShowStipulationPicker(true)}
            >
              {currentStipulationObj?.image_url && (
                <Image
                  source={{ uri: currentStipulationObj.image_url }}
                  style={styles.stipulationThumb}
                />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.selectButtonText}>
                  {currentStipulationObj?.name || "Seleccionar Estipulación"}
                </Text>
                {enableFinances && stipulationCost > 0 && (
                  <Text style={styles.stipCostText}>${stipulationCost}</Text>
                )}
              </View>
              <Text style={styles.selectArrow}>▼</Text>
            </TouchableOpacity>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>🏆 Lucha por Campeonato</Text>
              <Switch
                value={isTitleMatch}
                onValueChange={(val) => {
                  setIsTitleMatch(val);
                  if (!val) setSelectedTitleId(null);
                }}
                trackColor={{ false: "#333", true: "#E50914" }}
                thumbColor={isTitleMatch ? "#FFF" : "#888"}
              />
            </View>

            {isTitleMatch && (
              <View style={styles.titleContainer}>
                <Text style={styles.sectionLabel}>Campeonato en Juego:</Text>
                {availableTitles.length === 0 ? (
                  <Text style={styles.noDataText}>
                    No hay campeonatos elegibles (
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
                            isSelected && styles.chipSelected,
                          ]}
                          onPress={() => setSelectedTitleId(t.id)}
                        >
                          {titleImage ? (
                            <Image
                              source={{ uri: titleImage }}
                              style={styles.chipTitleImg}
                            />
                          ) : (
                            <Text style={{ fontSize: 16 }}>🏆</Text>
                          )}
                          <View>
                            <Text style={styles.chipText}>{titleName}</Text>
                            <Text style={styles.chipSubText}>
                              {isHeld ? "Defensa" : "Vacante"}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchLabel}>🚨 Ordenar Interferencia</Text>
                {enableFinances && (
                  <Text style={styles.switchSubLabel}>
                    Costo extra: +$2,000
                  </Text>
                )}
              </View>
              <Switch
                value={hasInterference}
                onValueChange={setHasInterference}
                trackColor={{ false: "#333", true: "#FFD700" }}
                thumbColor={hasInterference ? "#000" : "#888"}
              />
            </View>
          </View>
        ) : (
          <View style={styles.cardSection}>
            <Text style={styles.sectionLabel}>Tipo de Promo:</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowPromoTypePicker(true)}
            >
              <Text style={styles.selectButtonText}>
                {currentPromoObj?.name || "Seleccionar Tipo de Promo"}
                {enableFinances && promoCost > 0 ? ` ($${promoCost})` : ""}
              </Text>
              <Text style={styles.selectArrow}>▼</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>Participantes</Text>

          {(segmentType === "MATCH" ? teamSizes : isVsPromo ? [1, 1] : [1]).map(
            (size, index) => {
              const teamNum = index + 1;
              const currentTeamIds = participantsByTeam[teamNum] || [];

              return (
                <View key={`team-box-${teamNum}`} style={styles.teamBox}>
                  <Text style={styles.teamBoxTitle}>
                    {segmentType === "PROMO" && isVsPromo
                      ? teamNum === 1
                        ? "🎤 BANDO 1 (Desafiante)"
                        : "🗣️ BANDO 2 (Desafiado)"
                      : `BANDO ${teamNum}`}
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
                          <Image
                            source={{
                              uri:
                                wrestlerImg ||
                                "https://via.placeholder.com/100",
                            }}
                            style={styles.assignedAvatar}
                          />
                          <Text style={styles.assignedName}>
                            {wrestlerItem?.wrestlers?.name}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            handleRemoveWrestler(teamNum, rosterId)
                          }
                        >
                          <Text style={styles.btnRemoveText}>✕ Quitar</Text>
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
                    >
                      <Text style={styles.btnAddWrestlerText}>
                        ➕ Seleccionar Luchador ({currentTeamIds.length}/{size})
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            },
          )}
        </View>

        {enableFinances && (
          <View style={styles.financeCard}>
            <Text style={styles.financeTitle}>💰 Resumen del Costo</Text>
            <Text style={styles.financeText}>
              Costo Segmento: ${totalCost.toLocaleString()}
            </Text>
            <Text style={styles.financeText}>
              Presupuesto Restante: $
              {(currentBudget - totalCost).toLocaleString()}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.btnSave}
          onPress={handleSave}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnSaveText}>
              {isEditing ? "ACTUALIZAR SEGMENTO ✏️" : "GUARDAR SEGMENTO 🏁"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* MODAL BUSCADOR DE LUCHADORES */}
      <Modal
        visible={wrestlerPickerTeam !== null}
        transparent
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.wrestlerModalContent}>
            <Text style={styles.pickerTitle}>
              Seleccionar Luchador (Bando {wrestlerPickerTeam})
            </Text>

            <TextInput
              style={styles.searchInput}
              placeholder="🔍 Escribe el nombre..."
              placeholderTextColor="#777"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <View style={styles.genderRow}>
              {(["ALL", "MALE", "FEMALE"] as const).map((g) => (
                <TouchableOpacity
                  key={`g-${g}`}
                  style={[
                    styles.genderChip,
                    genderFilter === g && styles.genderChipActive,
                  ]}
                  onPress={() => setGenderFilter(g)}
                >
                  <Text
                    style={[
                      styles.genderText,
                      genderFilter === g && styles.genderTextActive,
                    ]}
                  >
                    {g === "ALL"
                      ? "TODOS"
                      : g === "MALE"
                        ? "👨 HOMBRES"
                        : "👩 MUJERES"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView style={{ maxHeight: 350 }}>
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
                  >
                    <View style={styles.pickerLeft}>
                      <Image
                        source={{
                          uri: wrestlerImg || "https://via.placeholder.com/100",
                        }}
                        style={styles.pickerAvatar}
                      />
                      <Text style={styles.pickerWrestlerName}>
                        {item.wrestlers?.name}
                      </Text>
                    </View>
                    <Text style={styles.pickerWrestlerStatus}>
                      {isSelected ? "Ya asignado" : "Seleccionar ➔"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setWrestlerPickerTeam(null)}
              style={styles.btnClosePicker}
            >
              <Text style={styles.btnClosePickerText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL FORMATO DE LUCHA */}
      <Modal visible={showFormatPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <Text style={styles.pickerTitle}>Seleccionar Formato</Text>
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
                >
                  <Text style={styles.pickerItemText}>{f.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowFormatPicker(false)}
              style={styles.btnClosePicker}
            >
              <Text style={styles.btnClosePickerText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL ESTIPULACIÓN */}
      <Modal visible={showStipulationPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <Text style={styles.pickerTitle}>Seleccionar Estipulación</Text>
            <ScrollView style={{ maxHeight: 350 }}>
              {filteredStipulations.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={styles.pickerStipulationItem}
                  onPress={() => {
                    setSelectedStipulation(s.id);
                    setShowStipulationPicker(false);
                  }}
                >
                  {s.image_url ? (
                    <Image
                      source={{ uri: s.image_url }}
                      style={styles.pickerStipThumb}
                    />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerItemText}>{s.name}</Text>
                    {enableFinances && Number(s.cost) > 0 && (
                      <Text style={styles.pickerCostText}>
                        Costo: ${s.cost}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowStipulationPicker(false)}
              style={styles.btnClosePicker}
            >
              <Text style={styles.btnClosePickerText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL PROMO */}
      <Modal visible={showPromoTypePicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <Text style={styles.pickerTitle}>Tipo de Promo</Text>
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
                >
                  <Text style={styles.pickerItemText}>
                    {p.name}{" "}
                    {enableFinances && Number(p.cost) > 0 ? `($${p.cost})` : ""}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowPromoTypePicker(false)}
              style={styles.btnClosePicker}
            >
              <Text style={styles.btnClosePickerText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", paddingHorizontal: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 40,
    marginBottom: 16,
  },
  btnBack: { padding: 4 },
  btnBackText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },
  headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  scrollContent: { paddingBottom: 40 },
  tabRow: { flexDirection: "row", marginBottom: 16 },
  tabButton: {
    flex: 0.5,
    padding: 12,
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    borderRadius: 8,
    marginRight: 4,
  },
  tabButtonActive: { backgroundColor: "#E50914" },
  tabButtonDisabled: { opacity: 0.4 },
  tabText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  cardSection: {
    backgroundColor: "#1E1E1E",
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 10,
  },
  sectionLabel: {
    color: "#AAA",
    fontSize: 12,
    marginTop: 10,
    marginBottom: 6,
    fontWeight: "bold",
  },
  selectButton: {
    backgroundColor: "#2A2A2A",
    padding: 12,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  selectButtonStipulation: {
    backgroundColor: "#2A2A2A",
    padding: 10,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
    gap: 10,
  },
  stipulationThumb: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: "#111",
  },
  stipCostText: { color: "#FFD700", fontSize: 11, fontWeight: "bold" },
  selectButtonText: { color: "#FFF", fontSize: 13, fontWeight: "bold" },
  selectArrow: { color: "#888", fontSize: 10 },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
  },
  switchLabel: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  switchSubLabel: { color: "#FFD700", fontSize: 11, marginTop: 2 },
  chipRow: { marginBottom: 8 },
  chipTitleCard: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#333",
  },
  chipSelected: { backgroundColor: "#E50914", borderColor: "#E50914" },
  chipTitleImg: { width: 28, height: 28, resizeMode: "contain" },
  chipText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
  chipSubText: { color: "#DDD", fontSize: 10 },
  titleContainer: {
    backgroundColor: "#121212",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFD700",
    marginTop: 10,
  },
  noDataText: { color: "#777", fontSize: 12, fontStyle: "italic" },
  searchInput: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 10,
  },
  genderRow: { flexDirection: "row", marginBottom: 12, gap: 6 },
  genderChip: {
    flex: 1,
    backgroundColor: "#2A2A2A",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  genderChipActive: { backgroundColor: "#E50914" },
  genderText: { color: "#AAA", fontSize: 11, fontWeight: "bold" },
  genderTextActive: { color: "#FFF" },
  teamBox: {
    backgroundColor: "#121212",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  teamBoxTitle: {
    color: "#E50914",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
  },
  assignedCard: {
    backgroundColor: "#2A2A2A",
    padding: 8,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  assignedLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  assignedAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#111",
  },
  assignedName: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  btnRemoveText: { color: "#E50914", fontSize: 12, fontWeight: "bold" },
  btnAddWrestler: {
    backgroundColor: "#1A1A1A",
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#E50914",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnAddWrestlerText: { color: "#E50914", fontWeight: "bold", fontSize: 13 },
  financeCard: {
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#28A745",
    marginBottom: 16,
  },
  financeTitle: {
    color: "#28A745",
    fontWeight: "bold",
    fontSize: 13,
    marginBottom: 4,
  },
  financeText: { color: "#CCC", fontSize: 12 },
  btnSave: {
    backgroundColor: "#28A745",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  pickerModalContent: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#333",
  },
  wrestlerModalContent: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#333",
    maxHeight: 520,
  },
  pickerTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  pickerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
  },
  pickerStipulationItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pickerStipThumb: {
    width: 50,
    height: 35,
    borderRadius: 4,
    backgroundColor: "#111",
  },
  pickerCostText: { color: "#FFD700", fontSize: 11 },
  pickerItemText: { color: "#FFF", fontSize: 14 },
  pickerWrestlerItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  pickerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#222",
  },
  pickerWrestlerDisabled: { opacity: 0.4 },
  pickerWrestlerName: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
  pickerWrestlerStatus: { color: "#E50914", fontSize: 12 },
  btnClosePicker: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#E50914",
    borderRadius: 8,
  },
  btnClosePickerText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
});
