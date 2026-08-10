import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, ImageBackground, Animated } from "react-native";
import { Slot, useLocalSearchParams, useRouter } from "expo-router";
import Header from "../../components/ui/Header";
import Navbar from "../../components/ui/Navbar";
import { supabase } from "../../lib/supabase";
import { baseColors, DEFAULT_BRAND_COLOR } from "@/theme";

const MYGM_BG_URL =
  "https://raw.githubusercontent.com/eldeiivid/wwe-mymg-assets/f7eeef39e27598d2f7ec9099a52cf31a2f962f3c/backgrounds/mygm-background.png";

interface SaveFileData {
  enable_finances: boolean;
  current_week: number;
  season: number;
  brands?: {
    name: string;
    logo_url?: string;
    primary_color?: string;
    background_url?: string;
  };
  general_managers?: {
    name: string;
    image_url?: string;
  };
}

export default function GameLayout() {
  const router = useRouter();
  const { saveId } = useLocalSearchParams<{ saveId?: string }>();

  // Estado completo de la partida activa para el Header
  const [saveData, setSaveData] = useState<SaveFileData | null>(null);

  // Animación de pulso suave para la atmósfera de fondo (Reactiva al color de la marca)
  const spotlightPulse = useRef(new Animated.Value(0.2)).current;

  // Consultar configuración y datos de la partida activa
  useEffect(() => {
    async function loadSaveData() {
      if (!saveId) return;

      try {
        const { data, error } = await supabase
          .from("save_files")
          .select(
            `
            current_week,
            season,
            enable_finances,
            brands ( name, logo_url, primary_color, background_url ),
            general_managers ( name, image_url )
          `,
          )
          .eq("id", saveId)
          .single();

        if (!error && data) {
          setSaveData(data as unknown as SaveFileData);
        }
      } catch (err) {
        console.error("Error verificando información en layout:", err);
      }
    }

    loadSaveData();

    // Respiración de la luz neón de fondo
    Animated.loop(
      Animated.sequence([
        Animated.timing(spotlightPulse, {
          toValue: 0.45,
          duration: 3200,
          useNativeDriver: true,
        }),
        Animated.timing(spotlightPulse, {
          toValue: 0.2,
          duration: 3200,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [saveId]);

  const brandColor = saveData?.brands?.primary_color || DEFAULT_BRAND_COLOR;
  const brandBg = saveData?.brands?.background_url || MYGM_BG_URL;
  const currentWeek = saveData?.current_week || 1;
  const season = saveData?.season || 1;

  return (
    <View style={styles.container}>
      <ImageBackground
        source={{ uri: brandBg }}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Capa Oscura Cyberpunk Base */}
        <View style={styles.darkOverlay} />

        {/* Pulso de Neón Central Reactivo al Color de la Marca */}
        <Animated.View
          style={[
            styles.spotlightOverlay,
            {
              backgroundColor: `${brandColor}20`,
              opacity: spotlightPulse,
            },
          ]}
        />

        {/* Estructura Principal HUD */}
        <View style={styles.wrapper}>
          {/* 1. Header Fijo Arriba */}
          <Header
            title={(saveData?.brands?.name || "MI MARCA").toUpperCase()}
            subtitle={`GM: ${(saveData?.general_managers?.name || "GENERAL MANAGER").toUpperCase()}`}
            logoUrl={saveData?.brands?.logo_url}
            badgeText={`T${season} • SEM. ${currentWeek}`}
            brandColor={brandColor}
            showSettings={true}
            onRightPress={() => {
              if (saveId) {
                router.push({
                  pathname: "/(game)/settings" as any,
                  params: { saveId },
                });
              }
            }}
          />

          {/* 2. Pantalla Actual (Dashboard, Roster, Campeonatos, Show, Finanzas) */}
          <View style={styles.content}>
            <Slot />
          </View>

          {/* 3. Navbar Fijo Abajo */}
          <Navbar
            saveId={saveId}
            enableFinances={!!saveData?.enable_finances}
            brandColor={brandColor}
          />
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
    backgroundColor: "rgba(6, 6, 8, 0.88)",
  },
  spotlightOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  wrapper: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
