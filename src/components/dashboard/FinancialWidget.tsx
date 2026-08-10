import React from "react";
import { View, Text, StyleSheet } from "react-native";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-react-native";
import { baseColors, spacing, typography } from "@/theme";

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
      {/* Título de Sección HUD */}
      <View style={styles.sectionHeader}>
        <Wallet size={16} color="#10B981" />
        <Text style={styles.sectionTitle}>FINANZAS SEMANALES</Text>
      </View>

      <View style={styles.card}>
        {/* Cabecera de Presupuesto */}
        <View style={styles.headerRow}>
          <Text style={styles.budgetLabel}>PRESUPUESTO ACTUAL</Text>
          <Text style={styles.budgetValue}>
            ${currentBudget.toLocaleString()}
          </Text>
        </View>

        <View style={styles.divider} />

        {/* Tres Columnas de Métricas */}
        <View style={styles.statsRow}>
          {/* Ingresos */}
          <View style={styles.statBox}>
            <View style={styles.statLabelRow}>
              <TrendingUp size={12} color="#10B981" />
              <Text style={styles.statLabel}>INGRESOS</Text>
            </View>
            <Text style={[styles.statValue, { color: "#10B981" }]}>
              +${totalIncome.toLocaleString()}
            </Text>
          </View>

          <View style={styles.verticalDivider} />

          {/* Gastos */}
          <View style={styles.statBox}>
            <View style={styles.statLabelRow}>
              <TrendingDown size={12} color="#E50914" />
              <Text style={styles.statLabel}>GASTOS</Text>
            </View>
            <Text style={[styles.statValue, { color: "#E50914" }]}>
              -${totalExpenses.toLocaleString()}
            </Text>
          </View>

          <View style={styles.verticalDivider} />

          {/* Balance Neto */}
          <View style={styles.statBox}>
            <View style={styles.statLabelRow}>
              <DollarSign size={12} color={isProfit ? "#10B981" : "#E50914"} />
              <Text style={styles.statLabel}>BALANCE</Text>
            </View>
            <Text
              style={[
                styles.statValue,
                { color: isProfit ? "#10B981" : "#E50914" },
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
  container: {
    marginVertical: spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm + 2,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
  },

  /* TARJETA GLASSMÓRFICA */
  card: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: "rgba(16, 185, 129, 0.35)", // Borde verde neón tenue
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  budgetLabel: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  budgetValue: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: spacing.md,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statBox: {
    alignItems: "center",
    flex: 1,
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  statLabel: {
    color: baseColors.textMuted,
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
  statValue: {
    fontSize: typography.sizes.xs + 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.8,
  },
  verticalDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
});
