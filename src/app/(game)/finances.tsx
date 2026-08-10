import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { useLocalSearchParams, useFocusEffect } from "expo-router";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Plus,
  Minus,
  Wallet,
  PieChart,
  BarChart2,
} from "lucide-react-native";
import { financeService } from "../../services/financeService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export const EXPENSE_CATEGORIES = [
  { id: "expense_booking", label: "COSTO DE BOOKING" },
  { id: "expense_extra", label: "GASTOS EXTRAS" },
];

export const INCOME_CATEGORIES = [
  { id: "income_bonus", label: "BONO DE RENDIMIENTO" },
  { id: "income_sponsorship", label: "PATROCINIOS" },
  { id: "income_merch", label: "MERCANCÍA" },
  { id: "income_network", label: "DERECHOS DE TV" },
  { id: "income_other", label: "INGRESOS MISC." },
  { id: "income_extra", label: "INGRESOS EXTRAS" },
];

export default function FinancesScreen() {
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;
  const brandColor = (params.brandColor as string) || DEFAULT_BRAND_COLOR;

  const [loading, setLoading] = useState(true);
  const [currentBudget, setCurrentBudget] = useState(0);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [allWeeksRecords, setAllWeeksRecords] = useState<any[]>([]);

  // Inputs para transacciones extra
  const [extraIncomeInput, setExtraIncomeInput] = useState("");
  const [extraExpenseInput, setExtraExpenseInput] = useState("");
  const [submittingExtra, setSubmittingExtra] = useState(false);

  // Cargar datos utilizando el servicio
  const loadFinancialData = useCallback(async () => {
    if (!saveId) return;

    try {
      setLoading(true);
      const data = await financeService.getFinancesData(saveId);

      setCurrentBudget(data.currentBudget);
      setAllWeeksRecords(data.records);

      let targetWeek = selectedWeek;
      if (!targetWeek && data.records.length > 0) {
        targetWeek = data.records[0].week_number;
      }

      if (targetWeek) {
        setSelectedWeek(targetWeek);
        const match = data.records.find(
          (f: any) => f.week_number === targetWeek,
        );
        setWeeklyData(match || null);
      }
    } catch (error: any) {
      console.error("Error cargando finanzas:", error.message);
      Alert.alert("Error", "No se pudo cargar la información financiera.");
    } finally {
      setLoading(false);
    }
  }, [saveId, selectedWeek]);

  useFocusEffect(
    useCallback(() => {
      loadFinancialData();
    }, [loadFinancialData]),
  );

  const handleSelectWeek = (weekNum: number) => {
    setSelectedWeek(weekNum);
    const match = allWeeksRecords.find((f) => f.week_number === weekNum);
    setWeeklyData(match || null);
  };

  // Manejar adición de ingreso o gasto extra con el servicio
  const handleAddExtraTransaction = async (type: "INCOME" | "EXPENSE") => {
    const rawValue = type === "INCOME" ? extraIncomeInput : extraExpenseInput;
    const amount = Number(rawValue);

    if (!amount || isNaN(amount) || amount <= 0) {
      Alert.alert(
        "VALOR INVÁLIDO",
        "POR FAVOR INTRODUCE UNA CANTIDAD VÁLIDA MAYOR A 0.",
      );
      return;
    }

    if (!selectedWeek) {
      Alert.alert(
        "SELECCIONA SEMANA",
        "DEBES SELECCIONAR UNA SEMANA ACTIVA PARA REGISTRAR ESTE MOVIMIENTO.",
      );
      return;
    }

    try {
      setSubmittingExtra(true);
      const existingRecord = allWeeksRecords.find(
        (f) => f.week_number === selectedWeek,
      );

      await financeService.addExtraTransaction({
        saveId,
        weekNumber: selectedWeek,
        type,
        amount,
        currentBudget,
        existingRecord,
      });

      if (type === "INCOME") setExtraIncomeInput("");
      else setExtraExpenseInput("");

      Alert.alert(
        "¡ÉXITO!",
        type === "INCOME"
          ? "INGRESO EXTRA REGISTRADO."
          : "GASTO EXTRA REGISTRADO.",
      );
      loadFinancialData();
    } catch (error: any) {
      console.error("Error registrando movimiento extra:", error.message);
      Alert.alert("Error", "No se pudo registrar el movimiento.");
    } finally {
      setSubmittingExtra(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={brandColor} />
        <Text style={styles.loadingText}>CARGANDO FINANZAS...</Text>
      </View>
    );
  }

  const availableWeeks = allWeeksRecords.map((f) => f.week_number);

  // Cálculos para la mini gráfica de barras proporcional
  const maxWeeklyValue = allWeeksRecords.reduce((max, rec) => {
    const inc =
      Number(rec.income_bonus || 0) +
      Number(rec.income_sponsorship || 0) +
      Number(rec.income_merch || 0) +
      Number(rec.income_network || 0) +
      Number(rec.income_other || 0) +
      Number(rec.income_extra || 0);
    return inc > max ? inc : max;
  }, 1000);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* TARJETA PRINCIPAL DE CAJA */}
      <View style={[styles.budgetCard, { borderColor: `${brandColor}80` }]}>
        <View style={styles.budgetHeaderRow}>
          <Wallet size={18} color={brandColor} />
          <Text style={styles.budgetValueLabel}>
            PRESUPUESTO ACTUAL EN CAJA
          </Text>
        </View>
        <Text
          style={[styles.budgetValueText, currentBudget < 0 && styles.textRed]}
        >
          ${currentBudget.toLocaleString()}
        </Text>
      </View>

      {/* 📊 VISUALIZADOR GRÁFICO DE TENDENCIAS FINANCIERAS */}
      {allWeeksRecords.length > 0 && (
        <View style={styles.chartSectionCard}>
          <View style={styles.chartHeaderRow}>
            <BarChart2 size={16} color={brandColor} />
            <Text style={styles.sectionTitleNoMargin}>RENDIMIENTO SEMANAL</Text>
          </View>
          <Text style={styles.chartSub}>
            COMPARATIVA DE INGRESOS POR SEMANA
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chartBarsScroll}
          >
            {allWeeksRecords
              .slice()
              .reverse()
              .map((rec) => {
                const inc =
                  Number(rec.income_bonus || 0) +
                  Number(rec.income_sponsorship || 0) +
                  Number(rec.income_merch || 0) +
                  Number(rec.income_network || 0) +
                  Number(rec.income_other || 0) +
                  Number(rec.income_extra || 0);
                const exp =
                  Number(rec.expense_booking || 0) +
                  Number(rec.expense_extra || 0);
                const barHeight = Math.max(
                  16,
                  Math.min(90, (inc / maxWeeklyValue) * 90),
                );
                const isSelected = selectedWeek === rec.week_number;

                return (
                  <TouchableOpacity
                    key={`chart-bar-${rec.week_number}`}
                    style={styles.barColumn}
                    onPress={() => handleSelectWeek(rec.week_number)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.barValueText}>
                      ${(inc / 1000).toFixed(0)}k
                    </Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${barHeight}%`,
                            backgroundColor: isSelected
                              ? brandColor
                              : "rgba(16, 185, 129, 0.6)",
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.barWeekLabel,
                        isSelected && {
                          color: brandColor,
                          fontWeight: typography.weights.heavy,
                        },
                      ]}
                    >
                      S.{rec.week_number}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </ScrollView>
        </View>
      )}

      {/* SELECTOR DE SEMANAS */}
      <Text style={styles.sectionTitle}>HISTORIAL POR SEMANA</Text>
      {availableWeeks.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            AÚN NO HAY REGISTROS FINANCIEROS EN ESTA PARTIDA. SELECCIONA O
            AGREGA UN MOVIMIENTO PARA CREAR UNO.
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.weekScrollRow}
        >
          {availableWeeks.map((wk) => {
            const isSelected = selectedWeek === wk;
            return (
              <TouchableOpacity
                key={`fin-week-${wk}`}
                style={[
                  styles.weekChip,
                  isSelected && {
                    backgroundColor: brandColor,
                    borderColor: brandColor,
                  },
                ]}
                onPress={() => handleSelectWeek(wk)}
                activeOpacity={0.8}
              >
                <Calendar
                  size={12}
                  color={isSelected ? "#FFF" : baseColors.textMuted}
                />
                <Text
                  style={[
                    styles.weekChipText,
                    isSelected && styles.weekChipTextActive,
                  ]}
                >
                  SEMANA {wk}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* RESUMEN DE LA SEMANA SELECCIONADA */}
      {!weeklyData ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            NO HAY DATOS PARA LA SEMANA {selectedWeek || "ACTUAL"}. PUEDES
            REGISTRAR UN INGRESO O GASTO ABAJO PARA GENERARLOS.
          </Text>
        </View>
      ) : (
        <View>
          {(() => {
            const incomeBonus = Number(weeklyData.income_bonus || 0);
            const incomeSponsorship = Number(
              weeklyData.income_sponsorship || 0,
            );
            const incomeMerch = Number(weeklyData.income_merch || 0);
            const incomeNetwork = Number(weeklyData.income_network || 0);
            const incomeOther = Number(weeklyData.income_other || 0);
            const incomeExtra = Number(weeklyData.income_extra || 0);
            const totalIncome =
              incomeBonus +
              incomeSponsorship +
              incomeMerch +
              incomeNetwork +
              incomeOther +
              incomeExtra;

            const expenseBooking = Number(weeklyData.expense_booking || 0);
            const expenseExtra = Number(weeklyData.expense_extra || 0);
            const totalExpenses = expenseBooking + expenseExtra;

            const netProfit = totalIncome - totalExpenses;

            return (
              <View style={styles.weeklySummaryRow}>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>INGRESOS</Text>
                  <Text style={styles.incomeText}>
                    +${totalIncome.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>GASTOS</Text>
                  <Text style={styles.expenseText}>
                    -${totalExpenses.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>NETO</Text>
                  <Text
                    style={[styles.netText, netProfit < 0 && styles.textRed]}
                  >
                    ${netProfit.toLocaleString()}
                  </Text>
                </View>
              </View>
            );
          })()}

          {/* DESGLOSE DE INGRESOS */}
          <Text style={styles.categoryHeader}>
            <TrendingUp size={14} color="#10B981" /> INGRESOS DE LA SEMANA
          </Text>
          <View style={styles.categoryCard}>
            {INCOME_CATEGORIES.map((cat) => {
              const amount = weeklyData[cat.id] || 0;
              return (
                <View key={cat.id} style={styles.categoryRow}>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                  <Text style={styles.incomeItemText}>
                    +${amount.toLocaleString()}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* DESGLOSE DE GASTOS */}
          <Text style={styles.categoryHeader}>
            <TrendingDown size={14} color="#E50914" /> GASTOS DE LA SEMANA
          </Text>
          <View style={styles.categoryCard}>
            {EXPENSE_CATEGORIES.map((cat) => {
              const amount = weeklyData[cat.id] || 0;
              return (
                <View key={cat.id} style={styles.categoryRow}>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                  <Text style={styles.expenseItemText}>
                    -${amount.toLocaleString()}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* SECCIÓN MANUAL PARA AGREGAR GASTOS O INGRESOS EXTRAS */}
      <View style={styles.extraSectionCard}>
        <Text style={[styles.extraSectionTitle, { color: brandColor }]}>
          MOVIMIENTOS EXTRAS (SEMANA {selectedWeek || 1})
        </Text>

        <Text style={styles.inputSubLabel}>AGREGAR INGRESO EXTRA:</Text>
        <View style={styles.extraRow}>
          <TextInput
            style={styles.extraInput}
            placeholder="EJ. 10000"
            placeholderTextColor={baseColors.textMuted}
            keyboardType="numeric"
            value={extraIncomeInput}
            onChangeText={setExtraIncomeInput}
          />
          <TouchableOpacity
            style={styles.btnAddIncome}
            onPress={() => handleAddExtraTransaction("INCOME")}
            disabled={submittingExtra}
            activeOpacity={0.82}
          >
            <Plus size={14} color="#FFF" />
            <Text style={styles.btnText}>INGRESO</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.inputSubLabel}>AGREGAR GASTO EXTRA:</Text>
        <View style={styles.extraRow}>
          <TextInput
            style={styles.extraInput}
            placeholder="EJ. 5000"
            placeholderTextColor={baseColors.textMuted}
            keyboardType="numeric"
            value={extraExpenseInput}
            onChangeText={setExtraExpenseInput}
          />
          <TouchableOpacity
            style={styles.btnAddExpense}
            onPress={() => handleAddExtraTransaction("EXPENSE")}
            disabled={submittingExtra}
            activeOpacity={0.82}
          >
            <Minus size={14} color="#FFF" />
            <Text style={styles.btnText}>GASTO</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 30,
  },
  center: {
    flex: 1,
    backgroundColor: "#121212",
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
  budgetCard: {
    backgroundColor: "rgba(16, 16, 22, 0.88)",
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
  budgetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.xs,
  },
  budgetValueLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  budgetValueText: {
    color: "#10B981",
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  textRed: {
    color: "#E50914",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  sectionTitleNoMargin: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
  },

  /* 📊 ESTILOS DE LA GRÁFICA DE BARRAS */
  chartSectionCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 18,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  chartHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chartSub: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  chartBarsScroll: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: "flex-end",
    height: 140,
  },
  barColumn: {
    alignItems: "center",
    width: 42,
    height: "100%",
    justifyContent: "flex-end",
  },
  barValueText: {
    color: baseColors.textMuted,
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    marginBottom: 4,
  },
  barTrack: {
    width: 14,
    height: 90,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  barFill: {
    width: "100%",
    borderRadius: 7,
  },
  barWeekLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.bold,
    marginTop: 6,
    letterSpacing: 0.5,
  },

  weekScrollRow: {
    marginBottom: spacing.md,
    maxHeight: 48,
  },
  weekChip: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: spacing.xs + 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  weekChipText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  weekChipTextActive: {
    color: "#FFFFFF",
  },
  weeklySummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  summaryLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    marginBottom: 4,
  },
  incomeText: {
    color: "#10B981",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  expenseText: {
    color: "#E50914",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  netText: {
    color: "#FFD700",
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  categoryHeader: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    letterSpacing: 1.2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  categoryLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
  },
  incomeItemText: {
    color: "#10B981",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  expenseItemText: {
    color: "#E50914",
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  emptyBox: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.lg,
    borderRadius: 14,
    alignItems: "center",
    marginTop: spacing.xs,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  emptyText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    textAlign: "center",
    letterSpacing: 1,
  },
  extraSectionCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    padding: spacing.md,
    borderRadius: 16,
    marginTop: spacing.lg,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  extraSectionTitle: {
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    marginBottom: spacing.md,
    letterSpacing: 1.5,
  },
  inputSubLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    marginBottom: 6,
    letterSpacing: 1,
  },
  extraRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  extraInput: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#FFFFFF",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.heavy,
  },
  btnAddIncome: {
    backgroundColor: "#10B981",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    flexDirection: "row",
    gap: 6,
    height: 52,
  },
  btnAddExpense: {
    backgroundColor: "#E50914",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    flexDirection: "row",
    gap: 6,
    height: 52,
  },
  btnText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: 11,
    letterSpacing: 1.2,
  },
});
