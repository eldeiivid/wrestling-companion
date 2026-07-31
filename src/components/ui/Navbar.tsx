import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter, usePathname } from "expo-router";

interface NavbarProps {
  saveId?: string;
  enableFinances?: boolean; // 👈 Prop opcional para saber si se muestran finanzas
}

export default function Navbar({
  saveId,
  enableFinances = false,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Helper para saber qué pestaña está activa
  const isActive = (route: string) => pathname.includes(route);

  const navigateTo = (route: string) => {
    router.replace({
      pathname: `/(game)/${route}` as any,
      params: saveId ? { saveId } : undefined,
    });
  };

  return (
    <View style={styles.container}>
      {/* 1. Dashboard */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("dashboard")}
      >
        <Text style={[styles.icon, isActive("dashboard") && styles.activeText]}>
          🏠
        </Text>
        <Text
          style={[styles.label, isActive("dashboard") && styles.activeText]}
        >
          Inicio
        </Text>
      </TouchableOpacity>

      {/* 2. Roster */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("roster")}
      >
        <Text style={[styles.icon, isActive("roster") && styles.activeText]}>
          🤼‍♂️
        </Text>
        <Text style={[styles.label, isActive("roster") && styles.activeText]}>
          Roster
        </Text>
      </TouchableOpacity>

      {/* 3. Campeonatos */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("championships")}
      >
        <Text
          style={[styles.icon, isActive("championships") && styles.activeText]}
        >
          🏆
        </Text>
        <Text
          style={[styles.label, isActive("championships") && styles.activeText]}
        >
          Títulos
        </Text>
      </TouchableOpacity>

      {/* 4. Finanzas (Condicional: Solo aparece si la partida tiene finanzas activas) */}
      {enableFinances && (
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => navigateTo("finances")}
        >
          <Text
            style={[styles.icon, isActive("finances") && styles.activeText]}
          >
            💰
          </Text>
          <Text
            style={[styles.label, isActive("finances") && styles.activeText]}
          >
            Finanzas
          </Text>
        </TouchableOpacity>
      )}

      {/* 5. Show Semanal */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("show")}
      >
        <Text style={[styles.icon, isActive("show") && styles.activeText]}>
          🚀
        </Text>
        <Text style={[styles.label, isActive("show") && styles.activeText]}>
          Show
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#1E1E1E",
    borderTopWidth: 1,
    borderTopColor: "#2A2A2A",
    paddingVertical: 20,
    paddingBottom: 32,
    justifyContent: "space-around",
    alignItems: "center",
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  icon: {
    fontSize: 20,
    color: "#888",
  },
  label: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#888",
    marginTop: 2,
  },
  activeText: {
    color: "#E50914", // Rojo activo estilo Netflix/WWE
  },
});
