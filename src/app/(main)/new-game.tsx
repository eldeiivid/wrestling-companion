import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  User as UserIcon,
  DollarSign,
  Sparkles,
  Check,
  ChevronRight,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import { gameService, Brand, GeneralManager } from "../../services/gameService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export default function NewGameScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [gms, setGms] = useState<GeneralManager[]>([]);

  // Campos del Formulario
  const [saveName, setSaveName] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);
  const [selectedGmId, setSelectedGmId] = useState<number | null>(null);
  const [enableFinances, setEnableFinances] = useState(false);
  const [initialBudget, setInitialBudget] = useState("5000000");

  // Estados de foco para inputs
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isBudgetFocused, setIsBudgetFocused] = useState(false);

  useEffect(() => {
    loadCatalogs();
  }, []);

  const loadCatalogs = async () => {
    try {
      const { brands: fetchedBrands, gms: fetchedGms } =
        await gameService.getCatalogData();
      setBrands(fetchedBrands || []);
      setGms(fetchedGms || []);

      if (fetchedBrands && fetchedBrands.length > 0)
        setSelectedBrandId(fetchedBrands[0].id);
      if (fetchedGms && fetchedGms.length > 0)
        setSelectedGmId(fetchedGms[0].id);
    } catch (error: any) {
      Alert.alert("Error", "No se pudieron cargar las marcas y GMs.");
    } finally {
      setLoading(false);
    }
  };

  const selectedBrand = brands.find((b) => b.id === selectedBrandId);
  const selectedGm = gms.find((g) => g.id === selectedGmId);
  const brandAccentColor = selectedBrand?.primary_color || DEFAULT_BRAND_COLOR;

  const handleCreateGame = async () => {
    if (!saveName.trim()) {
      Alert.alert("Error", "Por favor escribe un nombre para tu universo.");
      return;
    }
    if (!selectedBrandId || !selectedGmId) {
      Alert.alert("Error", "Debes seleccionar una marca y un General Manager.");
      return;
    }
    if (!user) {
      Alert.alert("Error", "Sesión no válida.");
      return;
    }

    setSubmitting(true);
    try {
      const newSave = await gameService.createSaveFile({
        userId: user.id,
        name: saveName.trim(),
        brandId: selectedBrandId,
        gmId: selectedGmId,
        enableFinances,
        initialBudget: enableFinances ? parseFloat(initialBudget) || 0 : 0,
      });

      Alert.alert("¡UNIVERSO LISTO!", "Partida configurada correctamente.", [
        {
          text: "IR AL DRAFT",
          onPress: () =>
            router.replace({
              pathname: "/draft" as any,
              params: { saveId: newSave.id },
            }),
        },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={DEFAULT_BRAND_COLOR} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* HEADER BAR CON NAVEGACIÓN */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color="#FFF" />
          <Text style={styles.backButtonText}>VOLVER</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>NUEVO UNIVERSO</Text>
        <View style={{ width: 60 }} />
      </View>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled" // 👈 SOLUCIÓN CLAVE PARA PERMITIR ESCRITURA DENTRO DE SCROLLVIEW
        >
          {/* PASO 1: NOMBRE DEL UNIVERSO */}
          <View style={styles.sectionBlock}>
            <Text style={styles.stepTitle}>1. IDENTIFICACIÓN DE PARTIDA</Text>
            <View
              style={[
                styles.inputWrapper,
                isNameFocused && {
                  borderColor: brandAccentColor,
                  backgroundColor: `${brandAccentColor}15`,
                  shadowColor: brandAccentColor,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.6,
                  shadowRadius: 8,
                  elevation: 4,
                },
              ]}
            >
              <Sparkles
                size={18}
                color={isNameFocused ? brandAccentColor : baseColors.textMuted}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="EJ. MI MODO GM 2026"
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={saveName}
                onChangeText={setSaveName}
                onFocus={() => setIsNameFocused(true)}
                onBlur={() => setIsNameFocused(false)}
                editable={true} // 👈 Garantiza edición libre
                selectTextOnFocus={true}
              />
            </View>
          </View>

          {/* PASO 2: SELECCIÓN DE MARCA */}
          <View style={styles.sectionBlock}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>2. MARCA / SHOW PRINCIPAL</Text>
              {selectedBrand && (
                <Text
                  style={[
                    styles.selectedBrandBadge,
                    { color: brandAccentColor },
                  ]}
                >
                  {selectedBrand.name.toUpperCase()}
                </Text>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {brands.map((brand) => {
                const isSelected = selectedBrandId === brand.id;
                const color = brand.primary_color || DEFAULT_BRAND_COLOR;
                const bgImage = brand.background_url || brand.logo_url;

                return (
                  <TouchableOpacity
                    key={brand.id}
                    style={[
                      styles.brandHeroCard,
                      isSelected && {
                        borderColor: color,
                        borderWidth: 2,
                        shadowColor: color,
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.7,
                        shadowRadius: 10,
                        elevation: 8,
                      },
                    ]}
                    onPress={() => setSelectedBrandId(brand.id)}
                    activeOpacity={0.85}
                  >
                    <ImageBackground
                      source={bgImage ? { uri: bgImage } : undefined}
                      style={styles.brandHeroBg}
                      imageStyle={{ opacity: isSelected ? 0.5 : 0.2 }}
                      resizeMode="cover"
                    >
                      <View style={styles.brandHeroOverlay}>
                        {isSelected && (
                          <View
                            style={[
                              styles.checkBadge,
                              { backgroundColor: color },
                            ]}
                          >
                            <Check size={12} color="#FFF" />
                          </View>
                        )}

                        {brand.logo_url ? (
                          <Image
                            source={{ uri: brand.logo_url }}
                            style={styles.brandHeroLogo}
                            resizeMode="contain"
                          />
                        ) : null}
                      </View>
                    </ImageBackground>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* PASO 3: SELECCIÓN DE GENERAL MANAGER */}
          <View style={styles.sectionBlock}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>3. GENERAL MANAGER</Text>
              {selectedGm && (
                <Text style={styles.selectedGmBadge}>
                  {selectedGm.name.toUpperCase()}
                </Text>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {gms.map((gm) => {
                const isSelected = selectedGmId === gm.id;

                return (
                  <TouchableOpacity
                    key={gm.id}
                    style={[
                      styles.gmCard,
                      isSelected && {
                        borderColor: brandAccentColor,
                        borderWidth: 2,
                        shadowColor: brandAccentColor,
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.7,
                        shadowRadius: 10,
                        elevation: 8,
                      },
                    ]}
                    onPress={() => setSelectedGmId(gm.id)}
                    activeOpacity={0.85}
                  >
                    {isSelected && (
                      <View
                        style={[
                          styles.checkBadge,
                          { backgroundColor: brandAccentColor },
                        ]}
                      >
                        <Check size={12} color="#FFF" />
                      </View>
                    )}

                    <View style={styles.gmImageFrame}>
                      {gm.image_url ? (
                        <Image
                          source={{ uri: gm.image_url }}
                          style={styles.gmImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.gmPlaceholder}>
                          <UserIcon size={32} color={baseColors.textMuted} />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* PASO 4: FINANZAS Y PRESUPUESTO */}
          <View style={styles.financeBlock}>
            <View style={styles.switchHeader}>
              <View style={styles.switchTitleRow}>
                <DollarSign size={18} color={brandAccentColor} />
                <Text style={styles.stepTitle}>4. REGLAS DE PRESUPUESTO</Text>
              </View>
              <Switch
                value={enableFinances}
                onValueChange={setEnableFinances}
                trackColor={{
                  false: "rgba(255,255,255,0.1)",
                  true: brandAccentColor,
                }}
                thumbColor="#FFF"
              />
            </View>

            {enableFinances && (
              <View style={styles.budgetInputContainer}>
                <Text style={styles.budgetLabel}>PRESUPUESTO INICIAL ($)</Text>
                <View
                  style={[
                    styles.inputWrapper,
                    isBudgetFocused && {
                      borderColor: brandAccentColor,
                      backgroundColor: `${brandAccentColor}15`,
                      shadowColor: brandAccentColor,
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: 0.6,
                      shadowRadius: 8,
                      elevation: 4,
                    },
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={initialBudget}
                    onChangeText={setInitialBudget}
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    onFocus={() => setIsBudgetFocused(true)}
                    onBlur={() => setIsBudgetFocused(false)}
                    editable={true}
                  />
                </View>
              </View>
            )}
          </View>

          {/* BOTÓN PRINCIPAL DE ACCIÓN CIBER-GLOW */}
          <TouchableOpacity
            style={[
              styles.mainSubmitButton,
              { backgroundColor: brandAccentColor },
              {
                shadowColor: brandAccentColor,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.6,
                shadowRadius: 10,
                elevation: 8,
              },
              submitting && styles.buttonDisabled,
            ]}
            onPress={handleCreateGame}
            disabled={submitting}
            activeOpacity={0.82}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <View style={styles.buttonInner}>
                <Text style={styles.submitButtonText}>COMENZAR DRAFT</Text>
                <ChevronRight size={20} color="#FFF" />
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1.5,
    borderBottomColor: "rgba(255, 255, 255, 0.12)",
    backgroundColor: "rgba(10, 10, 14, 0.75)",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  backButtonText: {
    color: "#FFF",
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.2,
  },
  headerTitle: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 2.5,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl + 20,
  },
  sectionBlock: {
    marginTop: spacing.lg,
  },
  stepHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  stepTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  selectedBrandBadge: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  selectedGmBadge: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: "#FFF",
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: spacing.md,
    height: 52,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: typography.sizes.md - 1,
    fontWeight: typography.weights.semibold,
  },
  horizontalScroll: {
    paddingVertical: spacing.xs,
  },

  /* HERO BRANDS CARDS GLASSMÓRFICAS */
  brandHeroCard: {
    width: 170,
    height: 140,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    marginRight: spacing.md,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  brandHeroBg: {
    width: "100%",
    height: "100%",
  },
  brandHeroOverlay: {
    flex: 1,
    backgroundColor: "rgba(8, 8, 12, 0.4)",
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  brandHeroLogo: {
    width: 125,
    height: 68,
  },

  /* GM CARDS GLASSMÓRFICAS */
  gmCard: {
    width: 135,
    height: 170,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.xs + 2,
    marginRight: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    position: "relative",
  },
  gmImageFrame: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    overflow: "hidden",
  },
  gmImage: {
    width: "100%",
    height: "100%",
  },
  gmPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  checkBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },

  /* BLOQUE FINANZAS GLASSMÓRFICO */
  financeBlock: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md + 2,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    marginTop: spacing.lg,
  },
  switchHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  budgetInputContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  budgetLabel: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },

  /* BOTÓN CTA PRINCIPAL CIBER-GLOW */
  mainSubmitButton: {
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xl,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  submitButtonText: {
    color: "#FFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.md - 1,
    letterSpacing: 2,
  },
});
