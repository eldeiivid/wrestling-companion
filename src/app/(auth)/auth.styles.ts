import { StyleSheet } from "react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

export const authStyles = StyleSheet.create({
  keyboardContainer: {
    width: "100%",
    flex: 1,
    justifyContent: "center",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  animatedWrapper: {
    width: "100%",
    justifyContent: "center",
  },

  /* TARJETA GLASSMÓRFICA PREMIUM */
  dashboardCard: {
    backgroundColor: "rgba(18, 18, 24, 0.4)", // Translúcido sobrio estilo cristal oscuro
    borderRadius: 24,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)", // Bisel de luz tenue en el cristal
    overflow: "hidden",

    // Sombra de elevación limpia para despegar del fondo
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  cardHeader: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 3,
    marginBottom: spacing.xl,
    textAlign: "center",
  },

  /* ETIQUETAS DE CAMPO ELEGANTES */
  inputLabel: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    color: "rgba(255, 255, 255, 0.6)",
    letterSpacing: 1.5,
    marginBottom: 6,
    marginLeft: 4,
  },

  /* INPUTS TRANSLÚCIDOS ESTILO CRISTAL GRABADO */
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.35)", // Hueco oscuro integrado
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)", // Borde de vidrio casi imperceptible
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  inputWrapperFocused: {
    borderColor: DEFAULT_BRAND_COLOR, // El borde rojo solo se enciende al tocar el campo
    backgroundColor: "rgba(229, 9, 20, 0.06)",
  },
  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: typography.sizes.md - 1,
    fontWeight: typography.weights.semibold,
  },

  /* BOTÓN CTA CON COLOR VIBRANTE (Único punto de color fuerte) */
  button: {
    backgroundColor: DEFAULT_BRAND_COLOR,
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
    shadowColor: DEFAULT_BRAND_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.md - 1,
    letterSpacing: 2,
  },
  buttonIcon: {
    marginLeft: spacing.sm,
  },

  /* ENLACE INFERIOR */
  linkContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  linkText: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: typography.sizes.xs + 1,
    letterSpacing: 0.8,
  },
  linkHighlight: {
    color: DEFAULT_BRAND_COLOR,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
  },
});
