import React from "react";
import { View, StyleSheet } from "react-native";
import { Slot } from "expo-router";
import Header from "../../components/ui/Header"; // Tu Header reusable

export default function MainLayout() {
  return (
    <View style={styles.container}>
      {/* Header global simple para la pantalla de inicio */}
      <Header title="Wrestling GM" subtitle="Partidas Guardadas" />

      {/* Aquí se renderiza index.tsx o new-game.tsx */}
      <View style={styles.content}>
        <Slot />
      </View>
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
