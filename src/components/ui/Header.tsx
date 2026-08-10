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
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Settings } from "lucide-react-native";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  saveId?: string;
  logoUrl?: string;
  badgeText?: string;
  rightText?: string;
  rightIcon?: React.ReactNode;
  rightComponent?: React.ReactNode;
  onRightPress?: () => void;
  brandColor?: string;
  showSettings?: boolean;
}

export default function Header({
  title,
  subtitle,
  showBack = false,
  saveId,
  logoUrl,
  badgeText,
  rightText,
  rightIcon,
  rightComponent,
  onRightPress,
  brandColor = DEFAULT_BRAND_COLOR,
  showSettings = false,
}: HeaderProps) {
  const router = useRouter();

  const handleOpenSettings = () => {
    if (onRightPress) {
      onRightPress();
    } else if (saveId) {
      router.push({
        pathname: "/(game)/settings" as any,
        params: { saveId },
      });
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { borderBottomColor: `${brandColor}40` }]}
    >
      <View style={styles.headerContainer}>
        {/* LADO IZQUIERDO: Volver + Logo de la Marca + Título */}
        <View style={styles.leftGroup}>
          {showBack && (
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>
          )}

          {/* Logo oficial de la Marca */}
          {logoUrl ? (
            <Image
              source={{ uri: logoUrl }}
              style={styles.brandLogoImage}
              resizeMode="contain"
            />
          ) : null}

          {/* Título y Subtítulo estilo HUD */}
          <View style={styles.titleWrapper}>
            <Text style={styles.titleText} numberOfLines={1}>
              {title.toUpperCase()}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitleText} numberOfLines={1}>
                {subtitle.toUpperCase()}
              </Text>
            ) : null}
          </View>
        </View>

        {/* LADO DERECHO: Badge de Transmisión + Configuración */}
        <View style={styles.rightGroup}>
          {badgeText && (
            <View
              style={[
                styles.broadcastBadge,
                {
                  borderColor: `${brandColor}80`,
                  backgroundColor: `${brandColor}20`,
                },
              ]}
            >
              <Text style={[styles.broadcastBadgeText, { color: brandColor }]}>
                {badgeText.toUpperCase()}
              </Text>
            </View>
          )}

          {rightComponent ? (
            rightComponent
          ) : showSettings || rightText || rightIcon || onRightPress ? (
            <TouchableOpacity
              style={styles.settingsIconButton}
              onPress={handleOpenSettings}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              {rightIcon ? (
                rightIcon
              ) : showSettings ? (
                <Settings size={20} color="#FFFFFF" />
              ) : null}

              {rightText && (
                <Text style={[styles.actionText, { color: brandColor }]}>
                  {rightText.toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: "rgba(10, 10, 14, 0.82)", // Glassmorphism translúcido
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight || 20 : 0,
    borderBottomWidth: 1.5,
  },
  headerContainer: {
    backgroundColor: "transparent",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 68,
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    paddingRight: spacing.xs,
  },
  backBtn: {
    marginRight: spacing.xs,
  },
  brandLogoImage: {
    width: 42,
    height: 42,
  },
  titleWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  titleText: {
    color: "#FFFFFF",
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },
  subtitleText: {
    color: baseColors.textMuted,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 1.2,
    marginTop: 1,
  },
  rightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 4,
  },
  broadcastBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  broadcastBadgeText: {
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  settingsIconButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(20, 20, 26, 0.85)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  actionText: {
    fontWeight: typography.weights.heavy,
    fontSize: typography.sizes.xs,
    letterSpacing: 1,
  },
});
