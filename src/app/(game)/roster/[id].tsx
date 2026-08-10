import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  ImageBackground,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Trophy,
  Flame,
  Clock,
  FileText,
  SlidersHorizontal,
  UserX,
  Star,
  User,
  Mic,
  Swords,
  Shield,
  Crown,
  X,
} from "lucide-react-native";
import { wrestlerService } from "../../../services/wrestlerService";
import { rosterService } from "../../../services/rosterService";
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";
import { supabase } from "../../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

const WRESTLING_CLASSES = [
  "STRIKER",
  "CRUISERWEIGHT",
  "POWERHOUSE",
  "SPECIALIST",
  "GIANT",
];

interface WrestlerDetail {
  id: string;
  save_file_id: string;
  ring_level: number;
  mic: number;
  crowd: "face" | "heel";
  contract_weeks_left: number;
  wins?: number;
  losses?: number;
  main_class?: string;
  secondary_class?: string;
  wrestlers?: {
    id: string | number;
    name: string;
    main_class?: string;
    image_url?: string;
  };
}

export default function WrestlerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = params.id as string;

  // Estado del brandColor con respaldo y lectura desde la BD si no viene en params
  const [brandColor, setBrandColor] = useState<string>(
    (params.brandColor as string) || DEFAULT_BRAND_COLOR,
  );

  const [loading, setLoading] = useState(true);
  const [wrestlerData, setWrestlerData] = useState<WrestlerDetail | null>(null);

  const [activeTitle, setActiveTitle] = useState<{
    name: string;
    image_url?: string;
  } | null>(null);

  const [activeRivalry, setActiveRivalry] = useState<{
    level: number;
    opponentName: string;
  } | null>(null);

  const [lastMatch, setLastMatch] = useState<any | null>(null);
  const [trophyRoom, setTrophyRoom] = useState<any[]>([]);

  const [showContractModal, setShowContractModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [extraWeeks, setExtraWeeks] = useState("4");
  const [editWins, setEditWins] = useState("0");
  const [editLosses, setEditLosses] = useState("0");
  const [editMainClass, setEditMainClass] = useState("FIGHTER");
  const [editSecondaryClass, setEditSecondaryClass] = useState("");
  const [editCrowd, setEditCrowd] = useState<"face" | "heel">("face");
  const [editRingLevel, setEditRingLevel] = useState("50");
  const [editMic, setEditMic] = useState("3");

  const fetchWrestlerDetail = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);

      const data = await wrestlerService.getWrestlerDetail(id);
      setWrestlerData(data);

      // Si el luchador tiene save_file_id, consultamos el color de la marca si no lo teníamos
      if (data?.save_file_id && !params.brandColor) {
        const { data: saveFile } = await supabase
          .from("save_files")
          .select(
            `
            brands (
              primary_color
            )
          `,
          )
          .eq("id", data.save_file_id)
          .maybeSingle();

        const brandObj = Array.isArray(saveFile?.brands)
          ? saveFile.brands[0]
          : saveFile?.brands;

        if (brandObj?.primary_color) {
          setBrandColor(brandObj.primary_color);
        }
      }

      setEditWins((data.wins || 0).toString());
      setEditLosses((data.losses || 0).toString());

      const currentMainClass = (
        data.main_class ||
        data.wrestlers?.main_class ||
        "FIGHTER"
      ).toUpperCase();

      setEditMainClass(currentMainClass);
      setEditSecondaryClass((data.secondary_class || "").toUpperCase());
      setEditCrowd(data.crowd || "face");
      setEditRingLevel((data.ring_level || 50).toString());
      setEditMic((data.mic || 3).toString());

      const extras = await wrestlerService.getWrestlerExtras(
        data.id,
        data.save_file_id,
      );

      setActiveTitle(extras.activeTitle);
      setActiveRivalry(extras.activeRivalry);
      setLastMatch(extras.lastMatch);
      setTrophyRoom(extras.trophyRoom);
    } catch (error: any) {
      console.error("Error al cargar luchador:", error.message);
      Alert.alert(
        "ERROR",
        error.message || "NO SE PUDIERON OBTENER LOS DATOS.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, params.brandColor]);

  useEffect(() => {
    fetchWrestlerDetail();
  }, [fetchWrestlerDetail]);

  const handleUpdateContract = async () => {
    if (!wrestlerData) return;
    const addedWeeks = parseInt(extraWeeks) || 0;

    if (addedWeeks <= 0) {
      Alert.alert("ATENCIÓN", "INGRESA UNA CANTIDAD VÁLIDA DE SEMANAS.");
      return;
    }

    try {
      setActionLoading(true);
      await wrestlerService.updateContract(
        wrestlerData.id,
        wrestlerData.contract_weeks_left,
        addedWeeks,
      );

      await fetchWrestlerDetail();
      Alert.alert("ÉXITO", "CONTRATO ACTUALIZADO CORRECTAMENTE.");
      setShowContractModal(false);
    } catch (error: any) {
      Alert.alert(
        "ERROR AL GUARDAR",
        error.message || "NO SE PUDO ACTUALIZAR EL CONTRATO.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveAttributes = async () => {
    if (!wrestlerData) return;

    const micVal = Math.min(5, Math.max(1, parseInt(editMic) || 1));
    const ringVal = Math.min(100, Math.max(1, parseInt(editRingLevel) || 1));

    try {
      setActionLoading(true);

      await wrestlerService.updateAttributes({
        rosterId: wrestlerData.id,
        wrestlerBaseId: wrestlerData.wrestlers?.id,
        wins: parseInt(editWins) || 0,
        losses: parseInt(editLosses) || 0,
        mainClass: editMainClass,
        secondaryClass: editSecondaryClass,
        crowd: editCrowd,
        ringLevel: ringVal,
        mic: micVal,
      });

      await fetchWrestlerDetail();
      Alert.alert("ÉXITO", "ATRIBUTOS ACTUALIZADOS CORRECTAMENTE.");
      setShowEditModal(false);
    } catch (error: any) {
      Alert.alert(
        "ERROR AL GUARDAR",
        error.message || "NO SE PUDIERON ACTUALIZAR LOS ATRIBUTOS.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReleaseWrestler = async () => {
    if (!wrestlerData) return;

    try {
      setActionLoading(true);
      await rosterService.releaseWrestler(wrestlerData.id);

      Alert.alert(
        "LIBERADO",
        `${(wrestlerData.wrestlers?.name || "").toUpperCase()} HA SIDO DESPEDIDO DEL ROSTER Y SUS TÍTULOS QUEDARON VACANTES.`,
      );

      setShowReleaseModal(false);
      router.back();
    } catch (error: any) {
      Alert.alert("ERROR", error.message || "NO SE PUDO LIBERAR AL LUCHADOR.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingMark}>
          <Swords size={28} color={brandColor} />
        </View>
        <ActivityIndicator size="small" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO PERFIL...</Text>
      </View>
    );
  }

  if (!wrestlerData) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>LUCHADOR NO ENCONTRADO</Text>
      </View>
    );
  }

  const wrestler = Array.isArray(wrestlerData.wrestlers)
    ? wrestlerData.wrestlers[0]
    : wrestlerData.wrestlers;

  const isFace = wrestlerData.crowd === "face";

  const displayMainClass = (
    wrestlerData.main_class ||
    wrestler?.main_class ||
    "FIGHTER"
  ).toUpperCase();

  const totalMatches = (wrestlerData.wins || 0) + (wrestlerData.losses || 0);

  const winRate =
    totalMatches > 0
      ? Math.round(((wrestlerData.wins || 0) / totalMatches) * 100)
      : 0;

  const isLowContract = wrestlerData.contract_weeks_left <= 5;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* BARRA SUPERIOR */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <ArrowLeft size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.topBarTitle}>
            <Text style={styles.topBarEyebrow}>ROSTER</Text>
            <Text style={styles.topBarMain}>PERFIL DEL LUCHADOR</Text>
          </View>

          <View style={styles.topBarSpacer} />
        </View>

        {/* HERO CARD CON FONDO TEXTURIZADO Y FOTO SIN BORDES */}
        <View
          style={[
            styles.hero,
            {
              borderColor: isFace
                ? "rgba(16, 185, 129, 0.4)"
                : "rgba(229, 9, 20, 0.4)",
            },
          ]}
        >
          {/* Imagen de fondo texturizada con opacidad sutil */}
          <ImageBackground
            source={{
              uri: "https://github.com/eldeiivid/wwe-mymg-assets/blob/f7eeef39e27598d2f7ec9099a52cf31a2f962f3c/wwe-logo/sp-match-1.webp?raw=true",
            }}
            style={StyleSheet.absoluteFillObject}
            imageStyle={{
              opacity: 0.5,
              resizeMode: "cover",
            }}
          />

          <View
            style={[
              styles.heroGlow,
              {
                backgroundColor: isFace
                  ? "rgba(16,185,129,0.18)"
                  : "rgba(229,9,20,0.2)",
              },
            ]}
          />

          <View style={styles.heroTopRow}>
            <View
              style={[
                styles.roleBadge,
                isFace ? styles.faceBadge : styles.heelBadge,
              ]}
            >
              <View
                style={[
                  styles.roleDot,
                  {
                    backgroundColor: isFace ? "#10B981" : "#E50914",
                  },
                ]}
              />
              <Text style={styles.roleText}>{isFace ? "FACE" : "HEEL"}</Text>
            </View>

            {activeRivalry && (
              <View style={styles.rivalryBadge}>
                <Flame size={13} color="#FF2525" fill="#FF2525" />
                <Text style={styles.rivalryText}>
                  FEUDO NIVEL {activeRivalry.level}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.heroBody}>
            <View style={styles.heroInfo}>
              <Text style={styles.heroKicker}>WRESTLER</Text>

              <Text style={styles.heroName}>
                {(wrestler?.name || "DESCONOCIDO").toUpperCase()}
              </Text>

              <View style={styles.classRow}>
                <Text style={styles.classLabel}>CLASE</Text>
                <Text style={styles.classValue}>{displayMainClass}</Text>

                {wrestlerData.secondary_class && (
                  <>
                    <View style={styles.classDivider} />
                    <Text style={styles.classValue}>
                      {wrestlerData.secondary_class.toUpperCase()}
                    </Text>
                  </>
                )}
              </View>

              {activeRivalry && (
                <View style={styles.rivalryLine}>
                  <Flame size={14} color="#E50914" />
                  <Text style={styles.rivalryLineText}>
                    VS {activeRivalry.opponentName.toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            {/* FOTO DEL LUCHADOR LIMPIA SIN BORDE CIRCULAR */}
            <View style={styles.heroImageWrap}>
              <View
                style={[
                  styles.heroImageGlow,
                  {
                    backgroundColor: isFace
                      ? "rgba(16,185,129,0.22)"
                      : "rgba(229,9,20,0.22)",
                  },
                ]}
              />

              {wrestler?.image_url ? (
                <Image
                  source={{ uri: wrestler.image_url }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <User size={58} color="#686868" />
                </View>
              )}
            </View>
          </View>

          {activeTitle && (
            <View style={styles.championStrip}>
              <View style={styles.championIcon}>
                {activeTitle.image_url ? (
                  <Image
                    source={{ uri: activeTitle.image_url }}
                    style={styles.championBelt}
                    resizeMode="contain"
                  />
                ) : (
                  <Trophy size={18} color="#FFD83D" />
                )}
              </View>

              <View style={styles.championInfo}>
                <Text style={styles.championLabel}>CAMPEÓN ACTUAL</Text>
                <Text style={styles.championName} numberOfLines={1}>
                  {activeTitle.name.toUpperCase()}
                </Text>
              </View>

              <Crown size={18} color="#FFD83D" />
            </View>
          )}
        </View>

        {/* MÉTRICAS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>PERFORMANCE</Text>
          <Text style={styles.sectionTitle}>MÉTRICAS</Text>
        </View>

        <View style={styles.performanceCard}>
          <View style={styles.performanceMain}>
            <Text style={styles.performanceLabel}>WIN RATE</Text>
            <Text
              style={[
                styles.performanceValue,
                { color: winRate >= 50 ? "#43D17A" : "#FF3B3B" },
              ]}
            >
              {winRate}%
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${winRate}%`,
                    backgroundColor: winRate >= 50 ? "#43D17A" : "#FF3B3B",
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.performanceDivider} />

          <View style={styles.performanceStats}>
            <View style={styles.performanceStat}>
              <Text style={styles.performanceStatLabel}>W</Text>
              <Text style={styles.performanceStatValue}>
                {wrestlerData.wins || 0}
              </Text>
            </View>

            <View style={styles.performanceStat}>
              <Text style={styles.performanceStatLabel}>L</Text>
              <Text style={styles.performanceStatValue}>
                {wrestlerData.losses || 0}
              </Text>
            </View>

            <View style={styles.performanceStat}>
              <Text style={styles.performanceStatLabel}>RING</Text>
              <Text style={styles.performanceStatValue}>
                {wrestlerData.ring_level}
              </Text>
            </View>

            <View style={styles.performanceStat}>
              <Text style={styles.performanceStatLabel}>MIC</Text>
              <Text style={styles.performanceStatValue}>
                {wrestlerData.mic}/5
              </Text>
            </View>
          </View>
        </View>

        {/* CONTRATO */}
        <View style={styles.contractCard}>
          <View style={styles.contractIcon}>
            <FileText size={18} color={isLowContract ? "#FF3B3B" : "#43D17A"} />
          </View>

          <View style={styles.contractInfo}>
            <Text style={styles.contractLabel}>CONTRATO</Text>
            <Text
              style={[
                styles.contractValue,
                {
                  color: isLowContract ? "#FF3B3B" : "#FFFFFF",
                },
              ]}
            >
              {wrestlerData.contract_weeks_left} SEMANAS RESTANTES
            </Text>
          </View>

          {isLowContract && (
            <View style={styles.warningBadge}>
              <Text style={styles.warningText}>URGENTE</Text>
            </View>
          )}
        </View>

        {/* ÚLTIMO COMBATE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>RECENT SHOW</Text>
          <Text style={styles.sectionTitle}>ÚLTIMO COMBATE</Text>
        </View>

        {lastMatch ? (
          <View
            style={[
              styles.matchCard,
              {
                borderColor: lastMatch.isWinner
                  ? "rgba(67,209,122,0.45)"
                  : "rgba(229,9,20,0.45)",
              },
            ]}
          >
            <View style={styles.matchTop}>
              <View style={styles.matchWeek}>
                <Clock size={13} color="#8B8B8B" />
                <Text style={styles.matchWeekText}>
                  SEMANA {lastMatch.week}
                </Text>
              </View>

              <View
                style={[
                  styles.resultBadge,
                  lastMatch.isWinner ? styles.resultWin : styles.resultLoss,
                ]}
              >
                <Text
                  style={[
                    styles.resultText,
                    {
                      color: lastMatch.isWinner ? "#43D17A" : "#FF3B3B",
                    },
                  ]}
                >
                  {lastMatch.isWinner ? "VICTORIA" : "DERROTA"}
                </Text>
              </View>
            </View>

            <View style={styles.matchContent}>
              <View style={styles.matchIcon}>
                <Swords size={22} color="#FFFFFF" />
              </View>

              <View style={styles.matchDetails}>
                <Text style={styles.matchAgainst}>ENFRENTAMIENTO</Text>

                <Text
                  style={[styles.matchOpponent, { color: brandColor }]}
                  numberOfLines={2}
                >
                  {lastMatch.opponentText
                    ? lastMatch.opponentText.toUpperCase()
                    : "OPONENTE DESCONOCIDO"}
                </Text>

                {lastMatch.notes ? (
                  <Text style={styles.matchNotes} numberOfLines={2}>
                    {lastMatch.notes}
                  </Text>
                ) : null}
              </View>

              <View style={styles.ratingBlock}>
                <Star size={17} color="#FFD83D" fill="#FFD83D" />
                <Text style={styles.ratingValue}>{lastMatch.rating}</Text>
                <Text style={styles.ratingMax}>/5</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Swords size={24} color="#555555" />
            <Text style={styles.emptyTitle}>SIN COMBATES RECIENTES</Text>
            <Text style={styles.emptyText}>
              AÚN NO HAY RESULTADOS REGISTRADOS
            </Text>
          </View>
        )}

        {/* SALA DE TROFEOS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>CAREER</Text>
          <Text style={styles.sectionTitle}>SALA DE TROFEOS</Text>
        </View>

        {trophyRoom.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trophyList}
          >
            {trophyRoom.map((item, idx) => (
              <View key={idx} style={styles.trophyCard}>
                <View style={styles.trophyTop}>
                  <Text style={styles.trophyNumber}>#{item.reignNumber}</Text>
                  <Trophy size={15} color="#FFD83D" />
                </View>

                <View style={styles.trophyImageWrap}>
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.trophyImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Trophy size={42} color="#FFD83D" />
                  )}
                </View>

                <Text style={styles.trophyReign}>REINADO</Text>

                <Text style={styles.trophyDefenses}>
                  {item.defenses} DEFENSAS
                </Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyCard}>
            <Trophy size={24} color="#555555" />
            <Text style={styles.emptyTitle}>SIN CAMPEONATOS</Text>
            <Text style={styles.emptyText}>
              ESTE LUCHADOR AÚN NO TIENE REINADOS
            </Text>
          </View>
        )}

        {/* ACCIONES DEL GM (DISEÑO SUTIL Y ELEGANTE TIPO MENÚ SECUNDARIO) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>GENERAL MANAGER</Text>
          <Text style={styles.sectionTitle}>ACCIONES</Text>
        </View>

        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setShowContractModal(true)}
            activeOpacity={0.82}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: "rgba(67,209,122,0.12)" },
              ]}
            >
              <FileText size={18} color="#43D17A" />
            </View>

            <Text style={styles.actionTitle}>RENOVAR</Text>
            <Text style={styles.actionSubtitle}>Contrato</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.82}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: "rgba(70,140,255,0.12)" },
              ]}
            >
              <SlidersHorizontal size={18} color="#468CFF" />
            </View>

            <Text style={styles.actionTitle}>EDITAR</Text>
            <Text style={styles.actionSubtitle}>Atributos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, styles.releaseActionCard]}
            onPress={() => setShowReleaseModal(true)}
            activeOpacity={0.82}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: "rgba(229,9,20,0.12)" },
              ]}
            >
              <UserX size={18} color="#E50914" />
            </View>

            <Text style={styles.actionTitle}>LIBERAR</Text>
            <Text style={styles.actionSubtitle}>Luchador</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* MODAL 1: CONTRATO */}
      <CustomBottomSheet
        visible={showContractModal}
        onClose={() => setShowContractModal(false)}
      >
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetEyebrow}>ROSTER MANAGEMENT</Text>
            <Text style={styles.sheetTitle}>RENOVAR CONTRATO</Text>
          </View>

          <TouchableOpacity
            style={styles.sheetClose}
            onPress={() => setShowContractModal(false)}
          >
            <X size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <Text style={styles.inputLabel}>SEMANAS ADICIONALES</Text>

        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={extraWeeks}
          onChangeText={setExtraWeeks}
          placeholder="4"
          placeholderTextColor="#666666"
        />

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.btnCancel}
            onPress={() => setShowContractModal(false)}
            activeOpacity={0.82}
          >
            <Text style={styles.btnCancelText}>CANCELAR</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnModalSave, { backgroundColor: brandColor }]}
            onPress={handleUpdateContract}
            disabled={actionLoading}
            activeOpacity={0.82}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnModalSaveText}>GUARDAR</Text>
            )}
          </TouchableOpacity>
        </View>
      </CustomBottomSheet>

      {/* MODAL 2: ATRIBUTOS */}
      <CustomBottomSheet
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetContent}
        >
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetEyebrow}>ROSTER MANAGEMENT</Text>
              <Text style={styles.sheetTitle}>MODIFICAR ATRIBUTOS</Text>
            </View>

            <TouchableOpacity
              style={styles.sheetClose}
              onPress={() => setShowEditModal(false)}
            >
              <X size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputColumn}>
              <Text style={styles.inputLabel}>VICTORIAS</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={editWins}
                onChangeText={setEditWins}
                placeholderTextColor="#666666"
              />
            </View>

            <View style={styles.inputColumn}>
              <Text style={styles.inputLabel}>DERROTAS</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={editLosses}
                onChangeText={setEditLosses}
                placeholderTextColor="#666666"
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>BANDO</Text>

          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                editCrowd === "face" && styles.toggleFace,
              ]}
              onPress={() => setEditCrowd("face")}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.toggleDot,
                  {
                    backgroundColor:
                      editCrowd === "face" ? "#43D17A" : "#555555",
                  },
                ]}
              />
              <Text style={styles.toggleText}>FACE</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleButton,
                editCrowd === "heel" && styles.toggleHeel,
              ]}
              onPress={() => setEditCrowd("heel")}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.toggleDot,
                  {
                    backgroundColor:
                      editCrowd === "heel" ? "#E50914" : "#555555",
                  },
                ]}
              />
              <Text style={styles.toggleText}>HEEL</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>CLASE PRINCIPAL</Text>

          <View style={styles.chipsContainer}>
            {WRESTLING_CLASSES.map((cls) => {
              const selected =
                editMainClass.toLowerCase() === cls.toLowerCase();

              return (
                <TouchableOpacity
                  key={`main-${cls}`}
                  style={[
                    styles.chip,
                    selected && {
                      backgroundColor: brandColor,
                      borderColor: brandColor,
                    },
                  ]}
                  onPress={() => setEditMainClass(cls)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {cls}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>CLASE SECUNDARIA</Text>

          <View style={styles.chipsContainer}>
            <TouchableOpacity
              style={[
                styles.chip,
                editSecondaryClass === "" && {
                  backgroundColor: "rgba(255,255,255,0.16)",
                  borderColor: "rgba(255,255,255,0.25)",
                },
              ]}
              onPress={() => setEditSecondaryClass("")}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.chipText,
                  editSecondaryClass === "" && styles.chipTextSelected,
                ]}
              >
                NINGUNA
              </Text>
            </TouchableOpacity>

            {WRESTLING_CLASSES.map((cls) => {
              const selected =
                editSecondaryClass.toLowerCase() === cls.toLowerCase();

              return (
                <TouchableOpacity
                  key={`secondary-${cls}`}
                  style={[
                    styles.chip,
                    selected && styles.secondaryChipSelected,
                  ]}
                  onPress={() => setEditSecondaryClass(cls)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {cls}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>RING LEVEL</Text>

          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={editRingLevel}
            onChangeText={setEditRingLevel}
            placeholderTextColor="#666666"
          />

          <Text style={styles.inputLabel}>MIC LEVEL</Text>

          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={editMic}
            onChangeText={setEditMic}
            placeholderTextColor="#666666"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowEditModal(false)}
              activeOpacity={0.82}
            >
              <Text style={styles.btnCancelText}>CANCELAR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnModalSave, { backgroundColor: brandColor }]}
              onPress={handleSaveAttributes}
              disabled={actionLoading}
              activeOpacity={0.82}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.btnModalSaveText}>GUARDAR</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </CustomBottomSheet>

      {/* MODAL 3: LIBERAR */}
      <CustomBottomSheet
        visible={showReleaseModal}
        onClose={() => setShowReleaseModal(false)}
      >
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.dangerEyebrow}>ROSTER MANAGEMENT</Text>
            <Text style={styles.sheetTitle}>LIBERAR LUCHADOR</Text>
          </View>

          <TouchableOpacity
            style={styles.sheetClose}
            onPress={() => setShowReleaseModal(false)}
          >
            <X size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.releaseWarning}>
          <View style={styles.releaseWarningIcon}>
            <UserX size={24} color="#E50914" />
          </View>

          <Text style={styles.releaseWarningTitle}>RESCINDIR CONTRATO</Text>

          <Text style={styles.releaseWarningText}>
            ¿ESTÁS SEGURO DE QUE DESEAS RESCINDIR EL CONTRATO DE{" "}
            <Text style={styles.releaseWarningName}>
              {(wrestler?.name || "").toUpperCase()}
            </Text>
            ? ESTA ACCIÓN LO ELIMINARÁ DEL ROSTER ACTIVO Y DEJARÁ SUS TÍTULOS
            VACANTES.
          </Text>
        </View>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.btnCancel}
            onPress={() => setShowReleaseModal(false)}
            activeOpacity={0.82}
          >
            <Text style={styles.btnCancelText}>CANCELAR</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnModalSave, { backgroundColor: "#E50914" }]}
            onPress={handleReleaseWrestler}
            disabled={actionLoading}
            activeOpacity={0.82}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnModalSaveText}>LIBERAR</Text>
            )}
          </TouchableOpacity>
        </View>
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090909" },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 50,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#090909",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingMark: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  loadingText: {
    color: "#888888",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginTop: 12,
  },
  errorText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  topBar: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    alignItems: "center",
    justifyContent: "center",
  },
  topBarTitle: {
    flex: 1,
    paddingLeft: 13,
  },
  topBarEyebrow: {
    color: "#777777",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginBottom: 3,
  },
  topBarMain: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  topBarSpacer: {
    width: 42,
  },

  /* HERO CARD CON TEXTURA Y FOTO LIMPIA */
  hero: {
    minHeight: 355,
    borderRadius: 28,
    backgroundColor: "#111111",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: 24,
    position: "relative",
    padding: 18,
  },
  heroGlow: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -100,
    right: -90,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 5,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  faceBadge: {
    backgroundColor: "rgba(16,185,129,0.09)",
    borderColor: "rgba(16,185,129,0.3)",
  },
  heelBadge: {
    backgroundColor: "rgba(229,9,20,0.09)",
    borderColor: "rgba(229,9,20,0.3)",
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  roleText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.3,
  },
  rivalryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(229,9,20,0.1)",
    borderWidth: 1,
    borderColor: "rgba(229,9,20,0.3)",
  },
  rivalryText: {
    color: "#FF3B3B",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  heroBody: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    paddingTop: 28,
  },
  heroInfo: {
    flex: 1,
    paddingBottom: 24,
    zIndex: 3,
  },
  heroKicker: {
    color: "#777777",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2.2,
    marginBottom: 8,
  },
  heroName: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.4,
    lineHeight: 34,
    maxWidth: 220,
  },
  classRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 12,
  },
  classLabel: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.3,
    marginRight: 6,
  },
  classValue: {
    color: "#CFCFCF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  classDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#555555",
    marginHorizontal: 7,
  },
  rivalryLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 20,
  },
  rivalryLineText: {
    color: "#E50914",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    maxWidth: 170,
  },
  heroImageWrap: {
    width: 160,
    height: 250,
    objectFit: "cover",
    position: "relative",
    marginRight: -8,
    alignSelf: "flex-end",
  },
  heroImageGlow: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    right: 0,
    bottom: 35,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  portraitGradientOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 45,
    backgroundColor: "rgba(17, 17, 17, 0.7)",
  },
  avatarPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  championStrip: {
    height: 66,
    borderRadius: 16,
    backgroundColor: "rgba(255,216,61,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,216,61,0.2)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    zIndex: 5,
  },
  championIcon: {
    width: 52,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  championBelt: {
    width: 48,
    height: 32,
  },
  championInfo: {
    flex: 1,
    paddingHorizontal: 7,
  },
  championLabel: {
    color: "#A68F2A",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  championName: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.7,
  },

  /* PERFORMANCE */
  sectionHeader: {
    marginBottom: 10,
  },
  sectionEyebrow: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginBottom: 3,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.2,
  },
  performanceCard: {
    backgroundColor: "#151515",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  performanceMain: {
    flex: 1.05,
  },
  performanceLabel: {
    color: "#777777",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.4,
  },
  performanceValue: {
    fontSize: 31,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#272727",
    overflow: "hidden",
    marginTop: 8,
    width: "88%",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  performanceDivider: {
    width: 1,
    height: 58,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginHorizontal: 12,
  },
  performanceStats: {
    flex: 1.3,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    gap: 10,
  },
  performanceStat: {
    minWidth: 38,
    alignItems: "center",
  },
  performanceStatLabel: {
    color: "#666666",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  performanceStatValue: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: typography.weights.heavy,
    marginTop: 4,
  },

  /* CONTRATO */
  contractCard: {
    height: 72,
    borderRadius: 18,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 24,
  },
  contractIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  contractInfo: {
    flex: 1,
    paddingLeft: 11,
  },
  contractLabel: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.4,
  },
  contractValue: {
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.7,
    marginTop: 5,
  },
  warningBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: "rgba(229,9,20,0.12)",
    borderWidth: 1,
    borderColor: "rgba(229,9,20,0.3)",
  },
  warningText: {
    color: "#E50914",
    fontSize: 7,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  /* ÚLTIMO COMBATE */
  matchCard: {
    backgroundColor: "#151515",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  matchTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  matchWeek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  matchWeekText: {
    color: "#777777",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.3,
  },
  resultBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  resultWin: {
    backgroundColor: "rgba(67,209,122,0.08)",
    borderColor: "rgba(67,209,122,0.35)",
  },
  resultLoss: {
    backgroundColor: "rgba(229,9,20,0.08)",
    borderColor: "rgba(229,9,20,0.35)",
  },
  resultText: {
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  matchContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  matchIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#202020",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  matchDetails: {
    flex: 1,
  },
  matchAgainst: {
    color: "#666666",
    fontSize: 7,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: 5,
  },
  matchOpponent: {
    fontSize: 13,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.4,
  },
  matchNotes: {
    color: "#777777",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 5,
  },
  ratingBlock: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    marginLeft: 8,
  },
  ratingValue: {
    color: "#FFD83D",
    fontSize: 20,
    fontWeight: typography.weights.heavy,
    marginTop: 2,
  },
  ratingMax: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
  },

  emptyCard: {
    minHeight: 105,
    backgroundColor: "#151515",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    padding: 16,
  },
  emptyTitle: {
    color: "#888888",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.3,
    marginTop: 8,
  },
  emptyText: {
    color: "#555555",
    fontSize: 8,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.7,
    marginTop: 5,
  },

  /* SALA DE TROFEOS */
  trophyList: {
    gap: 10,
    paddingBottom: 24,
  },
  trophyCard: {
    width: 148,
    height: 170,
    backgroundColor: "#151515",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,216,61,0.18)",
    padding: 13,
  },
  trophyTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  trophyNumber: {
    color: "#806F22",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  trophyImageWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  trophyImage: {
    width: 115,
    height: 72,
  },
  trophyReign: {
    color: "#8B7B29",
    fontSize: 7,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    textAlign: "center",
  },
  trophyDefenses: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
    textAlign: "center",
    marginTop: 4,
  },

  /* ACCIONES DEL GM (DISEÑO SUTIL TIPO MENÚ) */
  actionsGrid: {
    flexDirection: "row",
    gap: 9,
  },
  actionCard: {
    flex: 1,
    minHeight: 112,
    backgroundColor: "#151515",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 12,
    justifyContent: "space-between",
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginTop: 9,
  },
  actionSubtitle: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.bold,
    marginTop: 2,
  },

  bottomSpace: {
    height: 25,
  },

  /* MODALES / BOTTOM SHEETS */
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  sheetEyebrow: {
    color: "#666666",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.7,
    marginBottom: 5,
  },
  dangerEyebrow: {
    color: "#E50914",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.7,
    marginBottom: 5,
  },
  sheetTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.5,
  },
  sheetClose: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetContent: {
    paddingBottom: 18,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  inputColumn: {
    flex: 1,
  },
  inputLabel: {
    color: "#777777",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.3,
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    height: 50,
    backgroundColor: "#171717",
    color: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: typography.weights.heavy,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  toggleRow: {
    flexDirection: "row",
    gap: 10,
  },
  toggleButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#171717",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  toggleFace: {
    backgroundColor: "rgba(67,209,122,0.08)",
    borderColor: "rgba(67,209,122,0.35)",
  },
  toggleHeel: {
    backgroundColor: "rgba(229,9,20,0.08)",
    borderColor: "rgba(229,9,20,0.35)",
  },
  toggleDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  toggleText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  chip: {
    backgroundColor: "#171717",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  secondaryChipSelected: {
    backgroundColor: "#7027A0",
    borderColor: "#8C36C2",
  },
  chipText: {
    color: "#777777",
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  chipTextSelected: {
    color: "#FFFFFF",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },
  btnCancel: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#171717",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  btnCancelText: {
    color: "#AAAAAA",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.1,
  },
  btnModalSave: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnModalSaveText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  releaseWarning: {
    backgroundColor: "rgba(229,9,20,0.055)",
    borderWidth: 1,
    borderColor: "rgba(229,9,20,0.18)",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
  },
  releaseWarningIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(229,9,20,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  releaseWarningTitle: {
    color: "#E50914",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  releaseWarningText: {
    color: "#777777",
    fontSize: 10,
    lineHeight: 17,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    marginTop: 10,
  },
  releaseWarningName: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
  },
  releaseActionCard: {
    backgroundColor: "rgba(229, 9, 20, 0.08)",
    borderColor: "rgba(229, 9, 20, 0.3)",
  },
});
