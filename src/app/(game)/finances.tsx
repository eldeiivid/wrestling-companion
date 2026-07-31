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
import { financeService } from "../../services/financeService";

export const EXPENSE_CATEGORIES = [
  { id: "expense_booking", label: "Booking Cost", icon: "🤼" },
  { id: "expense_extra", label: "Extra Expenses", icon: "💸" },
];

export const INCOME_CATEGORIES = [
  { id: "income_bonus", label: "Performance Bonus", icon: "⭐" },
  { id: "income_sponsorship", label: "Sponsorship", icon: "🤝" },
  { id: "income_merch", label: "Merchandise", icon: "👕" },
  { id: "income_network", label: "TV Rights", icon: "📺" },
  { id: "income_other", label: "Misc. Income", icon: "💰" },
  { id: "income_extra", label: "Extra Income", icon: "💡" },
];

export default function FinancesScreen() {
  const params = useLocalSearchParams();
  const saveId = params.saveId as string;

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
        "Valor inválido",
        "Por favor introduce una cantidad válida mayor a 0.",
      );
      return;
    }

    if (!selectedWeek) {
      Alert.alert(
        "Selecciona semana",
        "Debes seleccionar una semana activa para registrar este movimiento.",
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
        "¡Éxito! 💰",
        type === "INCOME"
          ? "Ingreso extra registrado."
          : "Gasto extra registrado.",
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
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={{ color: "#FFF", marginTop: 10 }}>
          Cargando Finanzas...
        </Text>
      </View>
    );
  }

  const availableWeeks = allWeeksRecords.map((f) => f.week_number);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      {/* TARJETA PRINCIPAL DE CAJA */}
      <View style={styles.budgetCard}>
        <Text style={styles.budgetValueLabel}>Presupuesto Actual en Caja</Text>
        <Text
          style={[styles.budgetValueText, currentBudget < 0 && styles.textRed]}
        >
          ${currentBudget.toLocaleString()}
        </Text>
      </View>

      {/* SELECTOR DE SEMANAS */}
      <Text style={styles.sectionTitle}>Historial por Semana</Text>
      {availableWeeks.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aún no hay registros financieros en esta partida. Selecciona o
            agrega un movimiento para crear uno.
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.weekScrollRow}
        >
          {availableWeeks.map((wk) => (
            <TouchableOpacity
              key={`fin-week-${wk}`}
              style={[
                styles.weekChip,
                selectedWeek === wk && styles.weekChipActive,
              ]}
              onPress={() => handleSelectWeek(wk)}
            >
              <Text
                style={[
                  styles.weekChipText,
                  selectedWeek === wk && styles.weekChipTextActive,
                ]}
              >
                Semana {wk}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* RESUMEN DE LA SEMANA SELECCIONADA */}
      {!weeklyData ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No hay datos para la Semana {selectedWeek || "actual"}. Puedes
            registrar un ingreso o gasto abajo para generarlos.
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
                  <Text style={styles.summaryLabel}>Ingresos</Text>
                  <Text style={styles.incomeText}>
                    +${totalIncome.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>Gastos</Text>
                  <Text style={styles.expenseText}>
                    -${totalExpenses.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryLabel}>Neto</Text>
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
          <Text style={styles.categoryHeader}>🟢 Ingresos de la Semana</Text>
          <View style={styles.categoryCard}>
            {INCOME_CATEGORIES.map((cat) => {
              const amount = weeklyData[cat.id] || 0;
              return (
                <View key={cat.id} style={styles.categoryRow}>
                  <Text style={styles.categoryLabel}>
                    {cat.icon} {cat.label}
                  </Text>
                  <Text style={styles.incomeItemText}>
                    +${amount.toLocaleString()}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* DESGLOSE DE GASTOS */}
          <Text style={styles.categoryHeader}>🔴 Gastos de la Semana</Text>
          <View style={styles.categoryCard}>
            {EXPENSE_CATEGORIES.map((cat) => {
              const amount = weeklyData[cat.id] || 0;
              return (
                <View key={cat.id} style={styles.categoryRow}>
                  <Text style={styles.categoryLabel}>
                    {cat.icon} {cat.label}
                  </Text>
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
        <Text style={styles.extraSectionTitle}>
          ⚡ Movimientos Extra (Semana {selectedWeek || 1})
        </Text>

        <Text style={styles.inputSubLabel}>Agregar Ingreso Extra:</Text>
        <View style={styles.extraRow}>
          <TextInput
            style={styles.extraInput}
            placeholder="Ej. 10000"
            placeholderTextColor="#666"
            keyboardType="numeric"
            value={extraIncomeInput}
            onChangeText={setExtraIncomeInput}
          />
          <TouchableOpacity
            style={styles.btnAddIncome}
            onPress={() => handleAddExtraTransaction("INCOME")}
            disabled={submittingExtra}
          >
            <Text style={styles.btnText}>+ Ingreso</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.inputSubLabel}>Agregar Gasto Extra:</Text>
        <View style={styles.extraRow}>
          <TextInput
            style={styles.extraInput}
            placeholder="Ej. 5000"
            placeholderTextColor="#666"
            keyboardType="numeric"
            value={extraExpenseInput}
            onChangeText={setExtraExpenseInput}
          />
          <TouchableOpacity
            style={styles.btnAddExpense}
            onPress={() => handleAddExtraTransaction("EXPENSE")}
            disabled={submittingExtra}
          >
            <Text style={styles.btnText}>- Gasto</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
  },
  budgetCard: {
    backgroundColor: "#1E1E1E",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  budgetValueLabel: {
    color: "#888",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 4,
  },
  budgetValueText: { color: "#28A745", fontSize: 26, fontWeight: "bold" },
  textRed: { color: "#E50914" },
  sectionTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
  },
  weekScrollRow: { marginBottom: 16, maxHeight: 44 },
  weekChip: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#333",
  },
  weekChipActive: { backgroundColor: "#E50914", borderColor: "#E50914" },
  weekChipText: { color: "#AAA", fontSize: 12, fontWeight: "bold" },
  weekChipTextActive: { color: "#FFF" },
  weeklySummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  summaryLabel: {
    color: "#888",
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 4,
  },
  incomeText: { color: "#28A745", fontSize: 13, fontWeight: "bold" },
  expenseText: { color: "#E50914", fontSize: 13, fontWeight: "bold" },
  netText: { color: "#FFD700", fontSize: 13, fontWeight: "bold" },
  categoryHeader: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 6,
  },
  categoryCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#333",
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A2A",
  },
  categoryLabel: { color: "#CCC", fontSize: 13 },
  incomeItemText: { color: "#28A745", fontSize: 13, fontWeight: "bold" },
  expenseItemText: { color: "#E50914", fontSize: 13, fontWeight: "bold" },
  emptyBox: {
    backgroundColor: "#1E1E1E",
    padding: 20,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 6,
  },
  emptyText: {
    color: "#777",
    fontSize: 12,
    textAlign: "center",
    fontStyle: "italic",
  },
  extraSectionCard: {
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#333",
  },
  extraSectionTitle: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 12,
  },
  inputSubLabel: { color: "#AAA", fontSize: 12, marginBottom: 4 },
  extraRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  extraInput: {
    flex: 1,
    backgroundColor: "#2A2A2A",
    color: "#FFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#333",
    fontSize: 13,
    fontWeight: "bold",
  },
  btnAddIncome: {
    backgroundColor: "#28A745",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  btnAddExpense: {
    backgroundColor: "#E50914",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  btnText: { color: "#FFF", fontWeight: "bold", fontSize: 13 },
});
