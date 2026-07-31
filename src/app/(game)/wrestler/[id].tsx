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
import CustomBottomSheet from "../../../components/ui/CustomBottomSheet";

// 🎯 LISTA EXACTA DE CLASES SEGÚN TU TABLA EN SUPABASE:
const WRESTLING_CLASSES = [
  "striker",
  "cruiserweight",
  "powerhouse",
  "specialist",
  "giant",
];

interface WrestlerDetail {
  id: string;
  ring_level: number;
  mic: number;
  crowd: "face" | "heel";
  contract_weeks_left: number;
  wins?: number;
  losses?: number;
  main_class?: string; // 👈 Permite leer la clase específica de esta partida
  secondary_class?: string;
  wrestlers?: {
    id: string;
    name: string;
    main_class: string;
    image_url?: string;
  };
}

export default function WrestlerDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [wrestlerData, setWrestlerData] = useState<WrestlerDetail | null>(null);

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

      // Priorizar main_class de la partida sobre el catálogo global
      const currentMainClass =
        data.main_class || data.wrestlers?.main_class || "Fighter";
      setEditMainClass(currentMainClass);

      setEditSecondaryClass(data.secondary_class || "");
      setEditCrowd(data.crowd || "face");
      setEditRingLevel((data.ring_level || 50).toString());
      setEditMic((data.mic || 3).toString());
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

  // 3️⃣ LIBERAR LUCHADOR
  const handleReleaseWrestler = async () => {
    if (!wrestlerData) return;

    try {
      setActionLoading(true);
      await wrestlerService.releaseWrestler(wrestlerData.id);

      Alert.alert(
        "Liberado",
        `${wrestlerData.wrestlers?.name} ha sido despedido del roster.`,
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

  const wrestler = wrestlerData.wrestlers;
  const isFace = wrestlerData.crowd === "face";
  const displayMainClass =
    wrestlerData.main_class || wrestler?.main_class || "FIGHTER";
  const hasSecondaryClass =
    wrestlerData.ring_level >= 15 || Boolean(wrestlerData.secondary_class);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>← Volver al Roster</Text>
      </TouchableOpacity>

      {/* 1. Card Principal */}
      <View style={styles.heroCard}>
        {wrestler?.image_url ? (
          <Image source={{ uri: wrestler.image_url }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>🤼‍♂️</Text>
          </View>
        )}

        <Text style={styles.wrestlerName}>{wrestler?.name}</Text>

        <Text style={styles.wrestlerClass}>
          Clase: {displayMainClass.toUpperCase()}
          {hasSecondaryClass && wrestlerData.secondary_class
            ? ` / ${wrestlerData.secondary_class.toUpperCase()}`
            : ""}
        </Text>

        <View
          style={[
            styles.crowdBadge,
            isFace ? styles.faceBadge : styles.heelBadge,
          ]}
        >
          <Text style={styles.crowdBadgeText}>
            {isFace ? "TÉCNICO (FACE)" : "RUDO (HEEL)"}
          </Text>
        </View>
      </View>

      {/* 2. Grid de Estadísticas */}
      <Text style={styles.sectionTitle}>Récord & Habilidades</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Récord (W - L)</Text>
          <Text style={styles.statValue}>
            {wrestlerData.wins || 0} - {wrestlerData.losses || 0}
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Semanas Contrato</Text>
          <Text style={styles.statValue}>
            {wrestlerData.contract_weeks_left} sem.
          </Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Ring Level</Text>
          <Text style={styles.statValue}>{wrestlerData.ring_level}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Mic Level</Text>
          <Text style={styles.statValue}>{wrestlerData.mic} / 5</Text>
        </View>
      </View>

      {/* 3. CTAs de Gestión */}
      <Text style={styles.sectionTitle}>Acciones de GM</Text>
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

          {/* Récord W/L */}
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

          {/* Bando (Face / Heel) */}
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

          {/* Clase Principal */}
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

          {/* Clase Secundaria */}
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

          {/* Ring & Mic Level */}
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
  heroCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 12 },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: { fontSize: 40 },
  wrestlerName: { color: "#FFF", fontSize: 24, fontWeight: "bold" },
  wrestlerClass: { color: "#AAA", fontSize: 12, marginTop: 4 },
  crowdBadge: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  faceBadge: { backgroundColor: "#007AFF" },
  heelBadge: { backgroundColor: "#DC3545" },
  crowdBadgeText: { color: "#FFF", fontSize: 11, fontWeight: "bold" },
  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statBox: {
    backgroundColor: "#1E1E1E",
    width: "48%",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center",
  },
  statLabel: { color: "#888", fontSize: 12 },
  statValue: { color: "#FFF", fontSize: 18, fontWeight: "bold", marginTop: 4 },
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
  modalTitle: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  modalSub: {
    color: "#AAA",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  inputLabel: {
    color: "#AAA",
    fontSize: 12,
    marginBottom: 6,
    marginTop: 12,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    borderRadius: 8,
    padding: 12,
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
    marginTop: 24,
    marginBottom: 10,
  },
  btnCancel: {
    backgroundColor: "#444",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnCancelText: { color: "#FFF", fontWeight: "bold" },
  btnSave: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: "center",
  },
  btnSaveText: { color: "#FFF", fontWeight: "bold" },
});
