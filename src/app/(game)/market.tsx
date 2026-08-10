import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Search, User, Shield, Mic, ShoppingBag } from "lucide-react-native";
import {
  marketService,
  FreeAgent,
  SaveInfo,
} from "../../services/marketService";
import CustomBottomSheet from "../../components/ui/CustomBottomSheet";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

const WRESTLING_CLASSES = [
  "TODOS",
  "STRIKER",
  "CRUISERWEIGHT",
  "POWERHOUSE",
  "SPECIALIST",
  "GIANT",
];

const STATUS_FILTERS = [
  { id: "ALL", label: "TODOS LOS ESTADOS" },
  { id: "local", label: "LOCAL" },
  { id: "active", label: "ACTIVE" },
  { id: "legend", label: "LEGEND" },
];

export default function MarketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR; // 👈 Color dinámico de la marca

  const [loading, setLoading] = useState(true);
  const [saveInfo, setSaveInfo] = useState<SaveInfo | null>(null);
  const [freeAgents, setFreeAgents] = useState<FreeAgent[]>([]);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("TODOS");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  // Modal & Formulario de Fichaje
  const [selectedWrestler, setSelectedWrestler] = useState<FreeAgent | null>(
    null,
  );
  const [contractWeeks, setContractWeeks] = useState("50");
  const [signingCost, setSigningCost] = useState("0");
  const [actionLoading, setActionLoading] = useState(false);

  // 1. Cargar Datos
  const loadMarketData = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);
      const [info, agents] = await Promise.all([
        marketService.getSaveInfo(saveId),
        marketService.getFreeAgents(saveId),
      ]);

      setSaveInfo(info);
      setFreeAgents(agents);
    } catch (error: any) {
      console.error("Error al cargar el Mercado:", error.message);
      Alert.alert("Error", "No se pudieron obtener los agentes libres.");
    } finally {
      setLoading(false);
    }
  }, [saveId]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  // 2. Filtrado local de Agentes Libres
  const filteredAgents = freeAgents.filter((agent) => {
    const matchesName = agent.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesClass =
      selectedClass === "TODOS" ||
      agent.main_class?.toLowerCase() === selectedClass.toLowerCase();

    const matchesStatus =
      selectedStatus === "ALL" ||
      agent.status?.toLowerCase() === selectedStatus.toLowerCase();

    return matchesName && matchesClass && matchesStatus;
  });

  // 3. Abrir Modal de Fichaje
  const handleOpenSignModal = (wrestler: FreeAgent) => {
    setSelectedWrestler(wrestler);
    setContractWeeks("50");
    setSigningCost("0");
  };

  // 4. Confirmar Contratación
  const handleConfirmSign = async () => {
    if (!selectedWrestler || !saveInfo) return;

    const weeksVal = parseInt(contractWeeks) || 0;
    const costVal = parseInt(signingCost) || 0;

    if (weeksVal <= 0) {
      Alert.alert("Atención", "Ingresa una cantidad válida de semanas.");
      return;
    }

    try {
      setActionLoading(true);

      await marketService.signWrestler({
        saveId: saveInfo.id,
        wrestler: selectedWrestler,
        contractWeeks: weeksVal,
        signingCost: costVal,
        enableFinances: saveInfo.enable_finances,
        currentBudget: saveInfo.current_budget,
      });

      Alert.alert(
        "¡Fichaje Completado!",
        `${selectedWrestler.name.toUpperCase()} ahora forma parte de tu Roster.`,
      );

      setSelectedWrestler(null);
      await loadMarketData();
    } catch (error: any) {
      Alert.alert(
        "Error en el Fichaje",
        error.message || "No se pudo realizar la contratación.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>BUSCANDO AGENTES LIBRES...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Info: Mercado & Presupuesto */}
      <View style={styles.headerBox}>
        <View>
          <Text style={styles.title}>MERCADO DE FICHAJES</Text>
          <Text style={styles.subtitle}>
            AGENTES LIBRES:{" "}
            <Text style={[styles.highlightCount, { color: brandColor }]}>
              {freeAgents.length}
            </Text>
          </Text>
        </View>

        {saveInfo?.enable_finances && (
          <View style={styles.budgetBadge}>
            <Text style={styles.budgetLabel}>PRESUPUESTO</Text>
            <Text style={styles.budgetValue}>
              ${(saveInfo.current_budget || 0).toLocaleString()}
            </Text>
          </View>
        )}
      </View>

      {/* Buscador */}
      <View style={[styles.searchWrapper, { borderColor: `${brandColor}50` }]}>
        <Search
          size={16}
          color={baseColors.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="BUSCAR AGENTE LIBRE..."
          placeholderTextColor={baseColors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Chips de Filtro por Estado */}
      <View style={styles.statusChipsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUS_FILTERS.map((st) => {
            const isSelected = selectedStatus === st.id;
            return (
              <TouchableOpacity
                key={st.id}
                style={[
                  styles.statusChip,
                  isSelected && {
                    backgroundColor: `${brandColor}25`,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setSelectedStatus(st.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    isSelected && {
                      color: brandColor,
                      fontWeight: typography.weights.heavy,
                    },
                  ]}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Chips de Categorías / Clases */}
      <View style={styles.classChipsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {WRESTLING_CLASSES.map((cls) => {
            const isSelected = selectedClass === cls;
            return (
              <TouchableOpacity
                key={cls}
                style={[
                  styles.classChip,
                  isSelected && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => setSelectedClass(cls)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.classChipText,
                    isSelected && styles.classChipTextActive,
                  ]}
                >
                  {cls}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Lista de Agentes Libres */}
      {filteredAgents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <ShoppingBag
            size={32}
            color={baseColors.textMuted}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyText}>
            NO HAY AGENTES LIBRES QUE COINCIDAN CON LA BÚSQUEDA.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredAgents}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            const isFace = item.crowd === "face";

            return (
              <TouchableOpacity
                style={[
                  styles.card,
                  isFace ? styles.cardFace : styles.cardHeel,
                  {
                    borderColor: isFace
                      ? "rgba(16, 185, 129, 0.35)"
                      : `${brandColor}40`,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => {
                  router.push({
                    pathname: "/(game)/market/[id]" as any,
                    params: { id: item.id, saveId, brandColor },
                  });
                }}
              >
                {/* Avatar */}
                <View style={styles.avatarFrame}>
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <User size={22} color={baseColors.textMuted} />
                    </View>
                  )}
                </View>

                {/* Info Principal */}
                <View style={styles.cardInfo}>
                  <View style={styles.nameAndStatusRow}>
                    <Text style={styles.wrestlerName} numberOfLines={1}>
                      {item.name.toUpperCase()}
                    </Text>
                    <Text style={styles.statusBadgeText}>
                      {item.status ? item.status.toUpperCase() : "ACTIVE"}
                    </Text>
                  </View>
                  <Text style={styles.wrestlerClass}>
                    {item.main_class?.toUpperCase() || "FIGHTER"}
                  </Text>

                  <View style={styles.statsRow}>
                    <View style={styles.statPill}>
                      <Shield size={10} color="#007AFF" />
                      <Text style={styles.statPillVal}>
                        RING {item.ring_level || 50}
                      </Text>
                    </View>

                    <View style={styles.statPill}>
                      <Mic size={10} color="#FFD700" />
                      <Text style={styles.statPillVal}>
                        MIC {item.mic || 3}/5
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.crowdBadge,
                        isFace ? styles.faceBadge : styles.heelBadge,
                        !isFace && { backgroundColor: `${brandColor}CC` },
                      ]}
                    >
                      {item.crowd?.toUpperCase() || "FACE"}
                    </Text>
                  </View>
                </View>

                {/* Botón Contratar Dinámico con BrandColor */}
                <TouchableOpacity
                  style={[styles.btnSign, { backgroundColor: brandColor }]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleOpenSignModal(item);
                  }}
                  activeOpacity={0.82}
                >
                  <Text style={styles.btnSignText}>CONTRATAR</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* ==================== MODAL DE FICHAJE ==================== */}
      <CustomBottomSheet
        visible={Boolean(selectedWrestler)}
        onClose={() => setSelectedWrestler(null)}
      >
        {selectedWrestler && (
          <View>
            <Text style={styles.modalTitle}>FICHAR LUCHADOR</Text>
            <Text style={styles.modalSub}>
              CONFIGURA LAS CONDICIONES DEL CONTRATO PARA{" "}
              <Text
                style={{ fontWeight: typography.weights.heavy, color: "#FFF" }}
              >
                {selectedWrestler.name.toUpperCase()}
              </Text>
            </Text>

            {/* Input: Semanas de Contrato */}
            <Text style={styles.inputLabel}>SEMANAS DE CONTRATO:</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={contractWeeks}
              onChangeText={setContractWeeks}
              placeholderTextColor={baseColors.textMuted}
            />

            {/* Input: Costo / Precio (Solo si Finanzas activas) */}
            {saveInfo?.enable_finances && (
              <View style={{ marginTop: spacing.sm }}>
                <Text style={styles.inputLabel}>COSTO DEL FICHAJE ($):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={signingCost}
                  onChangeText={setSigningCost}
                  placeholderTextColor={baseColors.textMuted}
                />
                <Text style={styles.helperText}>
                  PRESUPUESTO DISPONIBLE: $
                  {(saveInfo.current_budget || 0).toLocaleString()}
                </Text>
              </View>
            )}

            {/* Acciones */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setSelectedWrestler(null)}
                activeOpacity={0.82}
              >
                <Text style={styles.btnCancelText}>CANCELAR</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnSave, { backgroundColor: brandColor }]}
                onPress={handleConfirmSign}
                disabled={actionLoading}
                activeOpacity={0.82}
              >
                {actionLoading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.btnSaveText}>CONFIRMAR FICHAJE</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </CustomBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.sm,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  headerBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 10,
    color: baseColors.textMuted,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginTop: 2,
  },
  highlightCount: {
    fontWeight: typography.weights.heavy,
  },
  budgetBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.4)",
    alignItems: "flex-end",
  },
  budgetLabel: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  budgetValue: {
    color: "#10B981",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },

  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm + 2,
    marginBottom: spacing.sm,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  statusChipsRow: {
    flexDirection: "row",
    marginBottom: spacing.xs + 4,
  },
  statusChip: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  statusChipText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },

  classChipsRow: {
    flexDirection: "row",
    marginBottom: spacing.md,
  },
  classChip: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  classChipText: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  classChipTextActive: {
    color: "#FFFFFF",
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1,
  },

  card: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.sm + 2,
    borderRadius: 14,
    marginBottom: spacing.xs + 4,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    minHeight: 78,
  },
  cardFace: {
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  cardHeel: {
    // Heredará dinámicamente el brandColor
  },
  avatarFrame: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: "hidden",
    marginRight: spacing.sm + 2,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  cardInfo: {
    flex: 1,
  },
  nameAndStatusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  wrestlerName: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
    flex: 1,
  },
  statusBadgeText: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    letterSpacing: 0.5,
  },
  wrestlerClass: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    marginVertical: 2,
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 6,
  },
  statPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 4,
  },
  statPillVal: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: typography.weights.heavy,
  },
  crowdBadge: {
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  faceBadge: { backgroundColor: "rgba(16, 185, 129, 0.85)" },
  heelBadge: {}, // Se aplicará brandColor en línea

  btnSign: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnSignText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 9,
    letterSpacing: 1,
  },

  /* MODAL */
  modalTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.sm + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  modalSub: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.bold,
    textAlign: "center",
    marginBottom: spacing.md,
    lineHeight: 18,
    letterSpacing: 0.8,
  },
  inputLabel: {
    color: baseColors.textMuted,
    fontSize: 11,
    fontWeight: typography.weights.heavy,
    marginBottom: 6,
    marginTop: spacing.sm,
    letterSpacing: 1,
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  helperText: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  btnCancel: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    height: 52,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  btnCancelText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  btnSave: {
    height: 52,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSaveText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
});
