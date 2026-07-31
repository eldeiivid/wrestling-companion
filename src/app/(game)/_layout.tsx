import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import { Slot, useLocalSearchParams, useRouter } from "expo-router";
import Header from "../../components/ui/Header";
import Navbar from "../../components/ui/Navbar";
import { supabase } from "../../lib/supabase"; // 👈 1. Importar Supabase

export default function GameLayout() {
  const router = useRouter();
  const { saveId } = useLocalSearchParams<{ saveId?: string }>();

  // Estado para saber si esta partida tiene activas las finanzas
  const [enableFinances, setEnableFinances] = useState(false);

  // Consultar configuración de finanzas de la partida activa
  useEffect(() => {
    async function checkFinances() {
      if (!saveId) return;

      try {
        const { data, error } = await supabase
          .from("save_files")
          .select("enable_finances")
          .eq("id", saveId)
          .single();

        if (!error && data) {
          setEnableFinances(!!data.enable_finances);
        }
      } catch (err) {
        console.error("Error verificando finanzas en layout:", err);
      }
    }

    checkFinances();
  }, [saveId]);

  useEffect(() => {
    console.log("🔥 [GameLayout] Se montó el Layout de (game)");
    console.log("📌 [GameLayout] saveId recibido:", saveId);
  }, [saveId]);

  return (
    <View style={styles.container}>
      {/* 1. Header Fijo Arriba */}
      <Header
        title="GM Mode"
        subtitle="Universo Activo"
        rightText="Salir"
        onRightPress={() => {
          console.log("🚪 [GameLayout] Saliendo a lista de partidas");
          router.replace("/(main)" as any);
        }}
      />

      {/* 2. Pantalla Actual (Dashboard, Roster, Campeonatos, Show, Finanzas) */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* 3. Navbar Fijo Abajo (Pasando el estado dinámico de finanzas) */}
      <Navbar saveId={saveId} enableFinances={enableFinances} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  content: {
    flex: 1,
  },
});
