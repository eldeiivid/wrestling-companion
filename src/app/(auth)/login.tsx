import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import { LogIn, ArrowRight } from "lucide-react-native";
import { authService } from "../../services/authService";
import { baseColors, DEFAULT_BRAND_COLOR } from "@/theme";
import { authStyles as styles } from "./auth.styles";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Por favor completa todos los campos.");
      return;
    }

    setLoading(true);
    try {
      await authService.signIn(email, password);
      router.replace("/(main)" as any);
    } catch (error: any) {
      Alert.alert("Error al iniciar sesión", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View style={[styles.animatedWrapper, { opacity: fadeAnim }]}>
          {/* PANEL GLASS-GLOW */}
          <View style={styles.dashboardCard}>
            <Text style={styles.cardHeader}>INICIAR SESIÓN</Text>

            {/* Campo Correo */}
            <View>
              <Text style={styles.inputLabel}>CORREO ELECTRÓNICO</Text>
              <View
                style={[
                  styles.inputWrapper,
                  isEmailFocused && styles.inputWrapperFocused,
                ]}
              >
                <TextInput
                  style={styles.input}
                  placeholder="ejemplo@roster.com"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  onFocus={() => setIsEmailFocused(true)}
                  onBlur={() => setIsEmailFocused(false)}
                />
              </View>
            </View>

            {/* Campo Contraseña */}
            <View>
              <Text style={styles.inputLabel}>CONTRASEÑA</Text>
              <View
                style={[
                  styles.inputWrapper,
                  isPasswordFocused && styles.inputWrapperFocused,
                ]}
              >
                <TextInput
                  style={styles.input}
                  placeholder="••••••••••••"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                />
              </View>
            </View>

            {/* Botón Principal Acceso */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.82}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <View style={styles.buttonContent}>
                  <Text style={styles.buttonText}>ENTRAR AL RING</Text>
                  <LogIn size={18} color="#FFF" style={styles.buttonIcon} />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Enlace Registro */}
          <TouchableOpacity
            style={styles.linkContainer}
            onPress={() => router.push("/register" as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>
              ¿NO TIENES CUENTA?{" "}
              <Text style={styles.linkHighlight}>REGÍSTRATE AQUÍ</Text>
            </Text>
            <ArrowRight size={16} color={DEFAULT_BRAND_COLOR} />
          </TouchableOpacity>
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}
