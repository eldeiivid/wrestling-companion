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
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { wrestlerService } from "../../../services/wrestlerService";
import { rosterService } from "../../../services/rosterService"; // 👈 Agregado para usar la liberación limpia
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";
import { supabase } from "../../../lib/supabase";

const WRESTLING_CLASSES = [
  "striker",
  "cruiserweight",
  "powerhouse",
  "specialist",
  "giant",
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
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [wrestlerData, setWrestlerData] = useState<WrestlerDetail | null>(null);

  // Extras
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [activeRivalry, setActiveRivalry] = useState<{
    level: number;
    opponentName: string;
  } | null>(null);
  const [lastMatch, setLastMatch] = useState<any | null>(null);
  const [trophyRoom, setTrophyRoom] = useState<any[]>([]);

  // Modales
  const [showContractModal, setShowContractModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Formulario: Contrato
  const [extraWeeks, setExtraWeeks] = useState("4");

  // Formulario: Edición
  const [editWins, setEditWins] = useState("0");
  const [editLosses, setEditLosses] = useState("0");
  const [editMainClass, setEditMainClass] = useState("Fighter");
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

      setEditWins((data.wins || 0).toString());
      setEditLosses((data.losses || 0).toString());

      const currentMainClass =
        data.main_class || data.wrestlers?.main_class || "Fighter";
      setEditMainClass(currentMainClass);

      setEditSecondaryClass(data.secondary_class || "");
      setEditCrowd(data.crowd || "face");
      setEditRingLevel((data.ring_level || 50).toString());
      setEditMic((data.mic || 3).toString());

      // Cargar Extras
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
        "Error",
        error.message || "No se pudieron obtener los datos.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchWrestlerDetail();
  }, [fetchWrestlerDetail]);

  // 1️⃣ RENOVAR CONTRATO
  const handleUpdateContract = async () => {
    if (!wrestlerData) return;
    const addedWeeks = parseInt(extraWeeks) || 0;

    if (addedWeeks <= 0) {
      Alert.alert("Atención", "Ingresa una cantidad válida de semanas.");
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
      Alert.alert("Éxito", "Contrato actualizado correctamente.");
      setShowContractModal(false);
    } catch (error: any) {
      Alert.alert(
        "Error al Guardar",
        error.message || "No se pudo actualizar el contrato.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // 2️⃣ MODIFICAR ATRIBUTOS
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
      Alert.alert("Éxito", "Atributos actualizados correctamente.");
      setShowEditModal(false);
    } catch (error: any) {
      Alert.alert(
        "Error al Guardar",
        error.message || "No se pudieron actualizar los atributos.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // 3️⃣ LIBERAR LUCHADOR (Actualizado para vaciar títulos y archivar rivalidades)
  const handleReleaseWrestler = async () => {
    if (!wrestlerData) return;

    try {
      setActionLoading(true);

      // Obtener la semana actual de la partida para registrar el cierre de reinados/feudos
      const { data: saveFile } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", wrestlerData.save_file_id)
        .single();

      const currentWeek = saveFile?.current_week || 1;

      // Usar rosterService con la lógica completa
      await rosterService.releaseWrestler(
        wrestlerData.save_file_id,
        wrestlerData.id,
        currentWeek,
      );

      Alert.alert(
        "Liberado",
        `${wrestlerData.wrestlers?.name} ha sido despedido del roster y sus títulos quedaron vacantes.`,
      );
      setShowReleaseModal(false);
      router.back();
    } catch (error: any) {
      Alert.alert("Error", error.message || "No se pudo liberar al luchador.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>Cargando perfil...</Text>
      </View>
    );
  }

  if (!wrestlerData) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#FFF" }}>Luchador no encontrado.</Text>
      </View>
    );
  }

  const wrestler = Array.isArray(wrestlerData.wrestlers)
    ? wrestlerData.wrestlers[0]
    : wrestlerData.wrestlers;
  const isFace = wrestlerData.crowd === "face";
  const displayMainClass =
    wrestlerData.main_class || wrestler?.main_class || "FIGHTER";

  const totalMatches = (wrestlerData.wins || 0) + (wrestlerData.losses || 0);
  const winRate =
    totalMatches > 0
      ? Math.round(((wrestlerData.wins || 0) / totalMatches) * 100)
      : 0;

  const isLowContract = wrestlerData.contract_weeks_left <= 5;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>← Volver al Roster</Text>
      </TouchableOpacity>

      {/* 1. Hero Card del Luchador */}
      <View style={styles.heroCard}>
        {/* Banner Campeón */}
        {activeTitle && (
          <View style={styles.champBanner}>
            <Text style={styles.champBannerText}>
              🏆 Campeón: {activeTitle}
            </Text>
          </View>
        )}

        {/* Avatar Grande con Borde de Bando */}
        <View
          style={[
            styles.avatarBorder,
            { borderColor: isFace ? "#007AFF" : "#DC3545" },
          ]}
        >
          {wrestler?.image_url ? (
            <Image source={{ uri: wrestler.image_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>🤼‍♂️</Text>
            </View>
          )}
        </View>

        <Text style={styles.wrestlerName}>{wrestler?.name}</Text>

        <Text style={styles.wrestlerClass}>
          Clase: {displayMainClass.toUpperCase()}
          {wrestlerData.secondary_class
            ? ` / ${wrestlerData.secondary_class.toUpperCase()}`
            : ""}
        </Text>

        {/* Bando + Rivalidad Activa */}
        <View style={styles.heroBadgesRow}>
          <View
            style={[
              styles.crowdBadge,
              isFace ? styles.faceBadge : styles.heelBadge,
            ]}
          >
            <Text style={styles.crowdBadgeText}>
              {isFace ? "😇 FACE" : "😈 HEEL"}
            </Text>
          </View>

          {activeRivalry && (
            <View style={styles.rivalryHeroBadge}>
              <Text style={styles.rivalryHeroText}>
                🔥 Feudo (Nv. {activeRivalry.level}): vs{" "}
                {activeRivalry.opponentName}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 2. Grid de Estadísticas & Desempeño */}
      <Text style={styles.sectionTitle}>Métricas & Desempeño</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Récord (W - L)</Text>
          <Text style={styles.statValue}>
            {wrestlerData.wins || 0} - {wrestlerData.losses || 0}
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Efectividad</Text>
          <Text style={[styles.statValue, { color: "#4CAF50" }]}>
            {winRate}% Win Rate
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Contrato</Text>
          <Text
            style={[
              styles.statValue,
              { color: isLowContract ? "#FF5252" : "#FFF" },
            ]}
          >
            {wrestlerData.contract_weeks_left} sem.
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Mic Level</Text>
          <Text style={styles.statValue}>{wrestlerData.mic} / 5</Text>
        </View>
      </View>

      {/* 3. Última Lucha en Show */}
      <Text style={styles.sectionTitle}>Último Combate</Text>
      {lastMatch ? (
        <View style={styles.lastMatchCard}>
          <View style={styles.lastMatchHeader}>
            <Text style={styles.lastMatchWeek}>Semana {lastMatch.week}</Text>
            <View
              style={[
                styles.resultBadge,
                { backgroundColor: lastMatch.isWinner ? "#2E7D32" : "#C62828" },
              ]}
            >
              <Text style={styles.resultBadgeText}>
                {lastMatch.isWinner ? "VICTORIA" : "DERROTA"}
              </Text>
            </View>
          </View>

          {/* Oponente(s) 🤼‍♂️ */}
          {lastMatch.opponentText ? (
            <Text style={styles.lastMatchOpponent}>
              {lastMatch.opponentText}
            </Text>
          ) : null}

          <Text style={styles.lastMatchNotes}>{lastMatch.notes}</Text>
          <Text style={styles.lastMatchRating}>
            ⭐ Rating del Segmento: {lastMatch.rating} / 5.0
          </Text>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Sin combates registrados recientemente.
          </Text>
        </View>
      )}

      {/* 4. Sala de Trofeos (Historial de Reinados) */}
      <Text style={styles.sectionTitle}>🏛️ Sala de Trofeos</Text>
      {trophyRoom.length > 0 ? (
        <View style={styles.trophyContainer}>
          {trophyRoom.map((item, idx) => (
            <View key={idx} style={styles.trophyCard}>
              <Text style={styles.trophyTitle}>🏆 {item.titleName}</Text>
              <Text style={styles.trophyDetail}>
                Reinado #{item.reignNumber} • {item.defenses} defensas exitosas
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Aún no ha obtenido campeonatos en esta partida.
          </Text>
        </View>
      )}

      {/* 5. CTAs de Gestión */}
      <Text style={styles.sectionTitle}>Acciones del GM</Text>
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.btn, styles.btnContract]}
          onPress={() => setShowContractModal(true)}
        >
          <Text style={styles.btnText}>📝 Renovar Contrato</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnEdit]}
          onPress={() => setShowEditModal(true)}
        >
          <Text style={styles.btnText}>⚙️ Modificar Atributos</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnRelease]}
          onPress={() => setShowReleaseModal(true)}
        >
          <Text style={styles.btnText}>🚨 Liberar Luchador</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL 1: ACTUALIZAR CONTRATO */}
      <CustomBottomSheet
        visible={showContractModal}
        onClose={() => setShowContractModal(false)}
      >
        <Text style={styles.modalTitle}>Renovar Contrato</Text>
        <Text style={styles.inputLabel}>Semanas adicionales a sumar:</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={extraWeeks}
          onChangeText={setExtraWeeks}
        />
        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.btnCancel}
            onPress={() => setShowContractModal(false)}
          >
            <Text style={styles.btnCancelText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnSave}
            onPress={handleUpdateContract}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnSaveText}>Guardar</Text>
            )}
          </TouchableOpacity>
        </View>
      </CustomBottomSheet>

      {/* MODAL 2: EDITAR ATRIBUTOS */}
      <CustomBottomSheet
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.modalTitle}>Modificar Atributos</Text>

          <View style={styles.rowInputs}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.inputLabel}>Victorias (Wins):</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={editWins}
                onChangeText={setEditWins}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Derrotas (Losses):</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={editLosses}
                onChangeText={setEditLosses}
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>Bando / Rol (Face u Heel):</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                editCrowd === "face" && styles.toggleActiveFace,
              ]}
              onPress={() => setEditCrowd("face")}
            >
              <Text style={styles.toggleText}>Face (Técnico)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                editCrowd === "heel" && styles.toggleActiveHeel,
              ]}
              onPress={() => setEditCrowd("heel")}
            >
              <Text style={styles.toggleText}>Heel (Rudo)</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Clase Principal:</Text>
          <View style={styles.chipsContainer}>
            {WRESTLING_CLASSES.map((cls) => {
              const isSelected =
                editMainClass.toLowerCase() === cls.toLowerCase();
              return (
                <TouchableOpacity
                  key={`main-${cls}`}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                  onPress={() => setEditMainClass(cls)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {cls}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Clase Secundaria (Opcional):</Text>
          <View style={styles.chipsContainer}>
            <TouchableOpacity
              style={[
                styles.chip,
                editSecondaryClass === "" && styles.chipSelectedNone,
              ]}
              onPress={() => setEditSecondaryClass("")}
            >
              <Text
                style={[
                  styles.chipText,
                  editSecondaryClass === "" && styles.chipTextSelected,
                ]}
              >
                Ninguna
              </Text>
            </TouchableOpacity>

            {WRESTLING_CLASSES.map((cls) => {
              const isSelected =
                editSecondaryClass.toLowerCase() === cls.toLowerCase();
              return (
                <TouchableOpacity
                  key={`sec-${cls}`}
                  style={[styles.chip, isSelected && styles.chipSelectedSec]}
                  onPress={() => setEditSecondaryClass(cls)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {cls}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Ring Level (1 - 100):</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={editRingLevel}
            onChangeText={setEditRingLevel}
          />

          <Text style={styles.inputLabel}>Mic Level (Máximo 5):</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={editMic}
            onChangeText={setEditMic}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowEditModal(false)}
            >
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnSave}
              onPress={handleSaveAttributes}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.btnSaveText}>Guardar Cambios</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </CustomBottomSheet>

      {/* MODAL 3: LIBERAR LUCHADOR */}
      <CustomBottomSheet
        visible={showReleaseModal}
        onClose={() => setShowReleaseModal(false)}
      >
        <Text style={[styles.modalTitle, { color: "#E50914" }]}>
          🚨 Liberar Luchador
        </Text>
        <Text style={styles.modalSub}>
          ¿Estás seguro de que deseas rescindir el contrato de{" "}
          <Text style={{ fontWeight: "bold", color: "#FFF" }}>
            {wrestler?.name}
          </Text>
          ? Esta acción lo eliminará de tu roster activo.
        </Text>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.btnCancel}
            onPress={() => setShowReleaseModal(false)}
          >
            <Text style={styles.btnCancelText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnSave, { backgroundColor: "#E50914" }]}
            onPress={handleReleaseWrestler}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.btnSaveText}>Sí, Liberar</Text>
            )}
          </TouchableOpacity>
        </View>
      </CustomBottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212" },
  content: { padding: 16, paddingBottom: 40 },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#FFF", marginTop: 12 },
  backButton: { marginBottom: 16 },
  backButtonText: { color: "#E50914", fontWeight: "bold", fontSize: 14 },

  /* Hero Card */
  heroCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
    position: "relative",
  },
  champBanner: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  champBannerText: { color: "#000", fontWeight: "bold", fontSize: 12 },

  avatarBorder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 3,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 40 },
  wrestlerName: { color: "#FFF", fontSize: 24, fontWeight: "bold" },
  wrestlerClass: { color: "#AAA", fontSize: 12, marginTop: 4 },

  heroBadgesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  crowdBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  faceBadge: { backgroundColor: "#007AFF" },
  heelBadge: { backgroundColor: "#DC3545" },
  crowdBadgeText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },

  rivalryHeroBadge: {
    backgroundColor: "rgba(229,9,20,0.2)",
    borderWidth: 1,
    borderColor: "#E50914",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rivalryHeroText: { color: "#FF5252", fontSize: 11, fontWeight: "bold" },

  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 14,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statBox: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center",
  },
  statLabel: { color: "#888", fontSize: 11, fontWeight: "600" },
  statValue: { color: "#FFF", fontSize: 16, fontWeight: "bold", marginTop: 4 },

  /* Última lucha */
  lastMatchCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  lastMatchHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  lastMatchWeek: { color: "#AAA", fontSize: 12, fontWeight: "bold" },
  resultBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  resultBadgeText: { color: "#FFF", fontSize: 10, fontWeight: "bold" },
  lastMatchNotes: { color: "#FFF", fontSize: 14, fontWeight: "bold" },
  lastMatchRating: {
    color: "#FFD700",
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },

  /* Trofeos */
  trophyContainer: { gap: 8, marginBottom: 10 },
  trophyCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: "#FFD700",
  },
  trophyTitle: { color: "#FFF", fontSize: 14, fontWeight: "bold" },
  trophyDetail: { color: "#AAA", fontSize: 11, marginTop: 2 },

  emptyCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  emptyText: { color: "#777", fontSize: 12 },

  actionsContainer: { marginTop: 8 },
  btn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  btnContract: { backgroundColor: "#2E7D32" },
  btnEdit: { backgroundColor: "#1976D2" },
  btnRelease: { backgroundColor: "#C62828" },
  btnText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },

  /* Modal Styles */
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 14,
    textAlign: "center",
  },
  modalSub: {
    color: "#AAA",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 6,
    marginTop: 10,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
  },
  rowInputs: { flexDirection: "row" },
  toggleRow: { flexDirection: "row", marginBottom: 6 },
  toggleBtn: {
    flex: 1,
    padding: 10,
    backgroundColor: "#2A2A2A",
    alignItems: "center",
    borderRadius: 8,
    marginRight: 6,
  },
  toggleActiveFace: { backgroundColor: "#007AFF" },
  toggleActiveHeel: { backgroundColor: "#DC3545" },
  toggleText: { color: "#FFF", fontWeight: "bold", fontSize: 12 },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 6,
  },
  chip: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
    marginBottom: 6,
  },
  chipSelected: { backgroundColor: "#E50914" },
  chipSelectedSec: { backgroundColor: "#9C27B0" },
  chipSelectedNone: { backgroundColor: "#666" },
  chipText: { color: "#888", fontSize: 12, fontWeight: "bold" },
  chipTextSelected: { color: "#FFF" },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 10,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
  lastMatchOpponent: {
    color: "#E50914",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 4,
  },
});
