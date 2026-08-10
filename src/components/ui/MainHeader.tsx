import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { LogOut, ArrowLeft, User } from "lucide-react-native";
import { authService } from "@/services/authService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface MainHeaderProps {
  title?: string;
  subtitle?: string;
  username?: string;
  showBack?: boolean;
}

export default function MainHeader({
  title = "MIS UNIVERSOS",
  subtitle = "Partidas Guardadas",
  username = "GM",
  showBack = false,
}: MainHeaderProps) {
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert("CERRAR SESIÓN", "¿Estás seguro de que deseas salir?", [
      { text: "CANCELAR", style: "cancel" },
      {
        text: "SALIR",
        style: "destructive",
        onPress: async () => {
          try {
            await authService.signOut();
            router.replace("/(auth)/login" as any);
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* LADO IZQUIERDO: Volver o Logo RosterX */}
        <View style={styles.leftSection}>
          {showBack ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <View style={styles.logoFrame}>
              <Image
                source={require("@/assets/images/icon.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          )}

          <View style={styles.titleBox}>
            <Text style={styles.title} numberOfLines={1}>
              {title.toUpperCase()}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle.toUpperCase()}
              </Text>
            ) : null}
          </View>
        </View>

        {/* LADO DERECHO: Perfil de Usuario + CTA Cerrar Sesión */}
        <View style={styles.rightSection}>
          <View style={styles.userBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.usernameText} numberOfLines={1}>
              GM: {username.toUpperCase()}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <LogOut size={18} color="rgba(255, 255, 255, 0.7)" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: "rgba(10, 10, 14, 0.75)", // Glassmorphism translúcido
    borderBottomWidth: 1.5,
    borderBottomColor: "rgba(229, 9, 20, 0.35)", // Borde Neón Rojo tenue
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight || 20 : 0,
  },
  container: {
    backgroundColor: "transparent",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 68,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: spacing.sm,
  },
  backButton: {
    paddingRight: spacing.sm,
  },
  logoFrame: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(24, 24, 30, 0.8)",
    borderWidth: 1,
    borderColor: "rgba(229, 9, 20, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.sm,
  },
  logoImage: {
    width: 28,
    height: 28,
  },
  titleBox: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
  },
  subtitle: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 1.2,
    marginTop: 1,
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 4,
  },
  userBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: DEFAULT_BRAND_COLOR,
  },
  usernameText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs - 1,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1,
    maxWidth: 95,
  },
  logoutButton: {
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
});
