import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, ImageBackground, Animated } from "react-native";
import { Slot } from "expo-router";
import MainHeader from "@/components/ui/MainHeader";
import { baseColors, DEFAULT_BRAND_COLOR } from "@/theme";
import { supabase } from "@/lib/supabase";

const MYGM_BG_URL =
  "https://raw.githubusercontent.com/eldeiivid/wwe-mymg-assets/f7eeef39e27598d2f7ec9099a52cf31a2f962f3c/backgrounds/mygm-background.png";

export default function MainLayout() {
  const [username, setUsername] = useState("GM");

  // Animación de pulso suave para la atmósfera de fondo (igual que en auth)
  const spotlightPulse = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    // 1. Obtener el nombre de usuario autenticado
    const getUserProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", user.id)
          .single();

        if (profile?.username) {
          setUsername(profile.username);
        }
      }
    };

    getUserProfile();

    // 2. Respiración de la luz de neón de fondo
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
        {/* Capa Oscura Cyberpunk Base */}
        <View style={styles.darkOverlay} />

        {/* Pulso de Neón Rojo Central */}
        <Animated.View
          style={[styles.spotlightOverlay, { opacity: spotlightPulse }]}
        />

        {/* Estructura Principal */}
        <View style={styles.wrapper}>
          {/* Header específico para la lista de universos */}
          <MainHeader username={username} />

          {/* Vistas hijas (index, new-game, draft, titles, etc.) */}
          <View style={styles.content}>
            <Slot />
          </View>
        </View>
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
  wrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
