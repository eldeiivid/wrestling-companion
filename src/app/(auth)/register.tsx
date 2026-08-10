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
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import { UserPlus, ArrowLeft } from "lucide-react-native";
import { authService } from "../../services/authService";
import { DEFAULT_BRAND_COLOR } from "@/theme";
import { authStyles as styles } from "./auth.styles";

export default function RegisterScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Estados de foco para micro-interacciones
  const [isUserFocused, setIsUserFocused] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Animación Fade suave de entrada
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleRegister = async () => {
    if (!username || !email || !password) {
      Alert.alert("Error", "Por favor completa todos los campos.");
      return;
    }

    setLoading(true);
    try {
      await authService.signUp(username, email, password);
      Alert.alert("¡ÉXITO!", "Cuenta registrada correctamente.", [
        { text: "OK", onPress: () => router.replace("/login" as any) },
      ]);
    } catch (error: any) {
      Alert.alert("Error al registrarse", error.message);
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
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[styles.animatedWrapper, { opacity: fadeAnim }]}
          >
            {/* PANEL GLASS-GLOW */}
            <View style={styles.dashboardCard}>
              <Text style={styles.cardHeader}>CREAR CUENTA</Text>

              {/* Campo Nombre de Usuario */}
              <View>
                <Text style={styles.inputLabel}>NOMBRE DE USUARIO</Text>
                <View
                  style={[
                    styles.inputWrapper,
                    isUserFocused && styles.inputWrapperFocused,
                  ]}
                >
                  <TextInput
                    style={styles.input}
                    placeholder="TuNombreDeGM"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    onFocus={() => setIsUserFocused(true)}
                    onBlur={() => setIsUserFocused(false)}
                  />
                </View>
              </View>

              {/* Campo Correo Electrónico */}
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

              {/* Botón Principal Registrarse */}
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.82}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <View style={styles.buttonContent}>
                    <Text style={styles.buttonText}>REGISTRARSE</Text>
                    <UserPlus
                      size={18}
                      color="#FFF"
                      style={styles.buttonIcon}
                    />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Enlace Volver a Login */}
            <TouchableOpacity
              style={styles.linkContainer}
              onPress={() => router.push("/login" as any)}
              activeOpacity={0.7}
            >
              <ArrowLeft size={16} color={DEFAULT_BRAND_COLOR} />
              <Text style={styles.linkText}>
                ¿YA TIENES CUENTA?{" "}
                <Text style={styles.linkHighlight}>INICIA SESIÓN</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}
