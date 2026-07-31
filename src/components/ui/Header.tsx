import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightText?: string;
  onRightPress?: () => void;
  brandColor?: string;
}

export default function Header({
  title,
  subtitle,
  showBack = false,
  rightText,
  onRightPress,
  brandColor = "#E50914",
}: HeaderProps) {
  const router = useRouter();

  return (
    <View style={[styles.container, { borderBottomColor: brandColor }]}>
      <View style={styles.leftSection}>
        {showBack && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
        )}

        <View>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>

      {rightText && onRightPress && (
        <TouchableOpacity style={styles.rightButton} onPress={onRightPress}>
          <Text style={[styles.rightText, { color: brandColor }]}>
            {rightText}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#1E1E1E",
    paddingHorizontal: 16,
    paddingTop: 60, // Espacio para el Notch / Status Bar
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 3,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  backButton: {
    marginRight: 12,
    paddingRight: 8,
  },
  backText: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "bold",
  },
  title: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#AAA",
    fontSize: 12,
    marginTop: 2,
  },
  rightButton: {
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 10,
  },
  rightText: {
    fontWeight: "bold",
    fontSize: 12,
  },
});
