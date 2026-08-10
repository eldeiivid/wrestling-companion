import React, { useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  ImageBackground,
  Animated,
  Image,
  Text,
  SafeAreaView,
} from "react-native";
import { Slot } from "expo-router";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

const MYGM_BG_URL =
  "https://raw.githubusercontent.com/eldeiivid/wwe-mymg-assets/f7eeef39e27598d2f7ec9099a52cf31a2f962f3c/backgrounds/mygm-background.png";

export default function AuthLayout() {
  // Animación de pulso suave para la atmósfera de luz de fondo
  const spotlightPulse = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    // Respiración del neón rojo de fondo
    Animated.loop(
      Animated.sequence([
        Animated.timing(spotlightPulse, {
          toValue: 0.45,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(spotlightPulse, {
          toValue: 0.2,
          duration: 3000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <ImageBackground
        source={{ uri: MYGM_BG_URL }}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Capa Oscura Cyberpunk / HUD Base */}
        <View style={styles.darkOverlay} />

        {/* Respiración de Neón Rojo Central (Sin líneas raras cruzando) */}
        <Animated.View
          style={[styles.spotlightOverlay, { opacity: spotlightPulse }]}
        />

        {/* --- ESTRUCTURA DE PANTALLA --- */}
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.wrapper}>
            {/* CABECERA ESTILO HUD SPORT */}
            <View style={styles.header}>
              <View style={styles.logoFrame}>
                <Image
                  source={require("@/assets/images/icon.png")}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.appTitle}>ROSTER</Text>
              <Text style={styles.appSubtitle}>GENERAL MANAGER COMPANION</Text>
            </View>

            {/* CONTENIDO (Formularios centrados) */}
            <View style={styles.content}>
              <Slot />
            </View>
          </View>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08080A",
  },
  backgroundImage: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.74)",
  },
  spotlightOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(175, 172, 172, 0.15)",
  },
  safeArea: {
    flex: 1,
  },
  wrapper: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  header: {
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  logoFrame: {
    width: 80,
    height: 80,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
    backgroundColor: "rgba(18, 18, 22, 0.6)",
    borderRadius: 16,
    marginBottom: spacing.xl,
  },
  logoImage: {
    width: 60,
    height: 60,
    borderRadius: 16,
  },
  systemStatusTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(10, 10, 12, 0.8)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    marginBottom: 6,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: DEFAULT_BRAND_COLOR,
  },
  statusText: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1.5,
  },
  appTitle: {
    fontSize: typography.sizes.xxl + 2,
    fontWeight: typography.weights.heavy,
    color: "#FFFFFF",
    letterSpacing: 4,
    textShadowColor: "rgba(229, 9, 20, 0.6)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  appSubtitle: {
    fontSize: typography.sizes.xs - 1,
    color: baseColors.textMuted,
    fontWeight: typography.weights.bold,
    letterSpacing: 2.5,
    marginTop: 2,
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
});
