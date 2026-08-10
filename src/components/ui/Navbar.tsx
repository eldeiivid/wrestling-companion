import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useRouter, usePathname } from "expo-router";
import {
  LayoutDashboard,
  Users,
  Trophy,
  DollarSign,
  Tv,
} from "lucide-react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface NavbarProps {
  saveId?: string;
  enableFinances?: boolean;
  brandColor?: string;
}

export default function Navbar({
  saveId,
  enableFinances = false,
  brandColor = DEFAULT_BRAND_COLOR,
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

  const activeColor = brandColor || DEFAULT_BRAND_COLOR;

  return (
    <View style={[styles.container, { borderTopColor: `${activeColor}40` }]}>
      {/* 1. Dashboard / Inicio */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("dashboard")}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.iconWrapper,
            isActive("dashboard") && {
              backgroundColor: `${activeColor}22`,
              borderColor: `${activeColor}60`,
            },
          ]}
        >
          <LayoutDashboard
            size={18}
            color={
              isActive("dashboard") ? activeColor : "rgba(255, 255, 255, 0.4)"
            }
          />
        </View>
        <Text
          style={[
            styles.label,
            isActive("dashboard") && { color: "#FFFFFF", fontWeight: "900" },
          ]}
        >
          INICIO
        </Text>
      </TouchableOpacity>

      {/* 2. Roster */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("roster")}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.iconWrapper,
            isActive("roster") && {
              backgroundColor: `${activeColor}22`,
              borderColor: `${activeColor}60`,
            },
          ]}
        >
          <Users
            size={18}
            color={
              isActive("roster") ? activeColor : "rgba(255, 255, 255, 0.4)"
            }
          />
        </View>
        <Text
          style={[
            styles.label,
            isActive("roster") && { color: "#FFFFFF", fontWeight: "900" },
          ]}
        >
          ROSTER
        </Text>
      </TouchableOpacity>

      {/* 3. Títulos / Campeonatos */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("championships")}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.iconWrapper,
            isActive("championships") && {
              backgroundColor: `${activeColor}22`,
              borderColor: `${activeColor}60`,
            },
          ]}
        >
          <Trophy
            size={18}
            color={
              isActive("championships")
                ? activeColor
                : "rgba(255, 255, 255, 0.4)"
            }
          />
        </View>
        <Text
          style={[
            styles.label,
            isActive("championships") && {
              color: "#FFFFFF",
              fontWeight: "900",
            },
          ]}
        >
          TÍTULOS
        </Text>
      </TouchableOpacity>

      {/* 4. Finanzas (Condicional) */}
      {enableFinances && (
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => navigateTo("finances")}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.iconWrapper,
              isActive("finances") && {
                backgroundColor: `${activeColor}22`,
                borderColor: `${activeColor}60`,
              },
            ]}
          >
            <DollarSign
              size={18}
              color={
                isActive("finances") ? activeColor : "rgba(255, 255, 255, 0.4)"
              }
            />
          </View>
          <Text
            style={[
              styles.label,
              isActive("finances") && { color: "#FFFFFF", fontWeight: "900" },
            ]}
          >
            FINANZAS
          </Text>
        </TouchableOpacity>
      )}

      {/* 5. Show Semanal */}
      <TouchableOpacity
        style={styles.tabItem}
        onPress={() => navigateTo("show")}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.iconWrapper,
            isActive("show") && {
              backgroundColor: `${activeColor}22`,
              borderColor: `${activeColor}60`,
            },
          ]}
        >
          <Tv
            size={18}
            color={isActive("show") ? activeColor : "rgba(255, 255, 255, 0.4)"}
          />
        </View>
        <Text
          style={[
            styles.label,
            isActive("show") && { color: "#FFFFFF", fontWeight: "900" },
          ]}
        >
          SHOW
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "rgba(10, 10, 14, 0.88)", // Glassmorphism oscuro anclado
    borderTopWidth: 1.5,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 28 : 12,
    justifyContent: "space-around",
    alignItems: "center",
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  iconWrapper: {
    width: 38,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  label: {
    fontSize: 8,
    fontWeight: typography.weights.heavy,
    color: "rgba(255, 255, 255, 0.4)",
    marginTop: 3,
    letterSpacing: 1.2,
  },
});
