import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface Props {
  finances: any | null;
  currentBudget: number;
}

export default function FinancialWidget({ finances, currentBudget }: Props) {
  const totalIncome = finances?.total_income || 0;
  const totalExpenses = finances?.total_expenses || 0;
  const netProfit = finances?.net_profit || 0;
  const isProfit = netProfit >= 0;

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>💰 Finanzas Semanales</Text>

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.budgetLabel}>PRESUPUESTO ACTUAL</Text>
          <Text style={styles.budgetValue}>
            ${currentBudget.toLocaleString()}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Ingresos Show</Text>
            <Text style={[styles.statValue, { color: "#4CAF50" }]}>
              +${totalIncome.toLocaleString()}
            </Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Gastos Show</Text>
            <Text style={[styles.statValue, { color: "#F44336" }]}>
              -${totalExpenses.toLocaleString()}
            </Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Balance Neto</Text>
            <Text
              style={[
                styles.statValue,
                { color: isProfit ? "#4CAF50" : "#F44336" },
              ]}
            >
              {isProfit ? "+" : ""}${netProfit.toLocaleString()}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 14, paddingHorizontal: 20 },
  sectionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  budgetLabel: { color: "#888", fontSize: 11, fontWeight: "bold" },
  budgetValue: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  divider: { height: 1, backgroundColor: "#2A2A2A", marginVertical: 12 },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statBox: { alignItems: "center", flex: 1 },
  statLabel: { color: "#888", fontSize: 10, fontWeight: "600" },
  statValue: { fontSize: 13, fontWeight: "bold", marginTop: 4 },
});
