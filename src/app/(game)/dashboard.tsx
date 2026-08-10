import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import {
  Users,
  Trophy,
  Flame,
  DollarSign,
  Award,
  ChevronRight,
  TrendingUp,
} from "lucide-react-native";
import { supabase } from "../../lib/supabase";
import NewsCarousel from "../../components/dashboard/NewsCarousel";
import LastShowSummary from "../../components/dashboard/LastShowSummary";
import ChampionsWidget from "../../components/dashboard/ChampionsWidget";
import RivalriesWidget from "../../components/dashboard/RivalriesWidget";
import FinancialWidget from "../../components/dashboard/FinancialWidget";
import HallOfFameWidget from "../../components/dashboard/HallOfFameWidget";
import {
  dashboardService,
  SaveNewsItem,
} from "../../services/dashboardService";
import { baseColors, DEFAULT_BRAND_COLOR, spacing, typography } from "@/theme";

interface SaveDetails {
  id: string;
  name: string;
  current_budget: number;
  current_week: number;
  season: number;
  enable_finances: boolean;
  brands?: {
    name: string;
    primary_color: string;
    logo_url?: string;
  };
  general_managers?: {
    name: string;
    image_url?: string;
  };
}

export default function DashboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const saveIdParam = params.saveId as string;

  const [loading, setLoading] = useState(true);
  const [saveData, setSaveData] = useState<SaveDetails | null>(null);
  const [news, setNews] = useState<SaveNewsItem[]>([]);
  const [previousShowData, setPreviousShowData] = useState<any>(null);
  const [champions, setChampions] = useState<any[]>([]);
  const [rivalries, setRivalries] = useState<any[]>([]);
  const [latestFinances, setLatestFinances] = useState<any>(null);
  const [hallOfFameMembers, setHallOfFameMembers] = useState<any[]>([]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/(auth)/login");
        return;
      }

      let query = supabase.from("save_files").select(`
          *,
          brands (name, primary_color, logo_url),
          general_managers (name, image_url)
        `);

      if (saveIdParam) {
        query = query.eq("id", saveIdParam);
      } else {
        query = query
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
      }

      const { data, error } = await query.limit(1).single();

      if (error) throw error;
      setSaveData(data);

      if (data?.id) {
        // 1. Cargar Noticias
        const newsData = await dashboardService.getLatestNews(data.id, 10);
        setNews(newsData);

        // 2. Cargar Resumen del Show Anterior
        const prevWeek = (data.current_week || 1) - 1;
        if (prevWeek >= 1) {
          const prevShowSummary = await dashboardService.getPreviousShowSummary(
            data.id,
            prevWeek,
          );
          setPreviousShowData(prevShowSummary);
        } else {
          setPreviousShowData(null);
        }

        // 3. Cargar Campeones Actuales
        const champsData = await dashboardService.getCurrentChampions(data.id);
        setChampions(champsData);

        // 4. Cargar Rivalidades Activas
        const feudsData = await dashboardService.getActiveRivalries(data.id);
        setRivalries(feudsData);

        // 5. Cargar Finanzas Semanales
        if (data?.enable_finances && prevWeek >= 1) {
          const finData = await dashboardService.getLatestFinances(
            data.id,
            prevWeek,
          );
          setLatestFinances(finData);
        }

        // 6. Cargar Hall of Fame
        const hofData = await dashboardService.getHallOfFameMembers(data.id);
        setHallOfFameMembers(hofData);
      }
    } catch (error: any) {
      console.error("Error cargando el Dashboard:", error.message);
      Alert.alert("Error", "No se pudo cargar la información de esta partida.");
    } finally {
      setLoading(false);
    }
  }, [saveIdParam]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData]),
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={DEFAULT_BRAND_COLOR} />
        <Text style={styles.loadingText}>CARGANDO UNIVERSO...</Text>
      </View>
    );
  }

  const brandColor = saveData?.brands?.primary_color || DEFAULT_BRAND_COLOR;
  const saveId = saveData?.id || saveIdParam;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. CHIP FINANCIERO COMPACTO (Únicamente si están activas las finanzas) */}
      {saveData?.enable_finances && (
        <View style={styles.financeBanner}>
          <View style={styles.financeBannerLeft}>
            <View style={styles.financeIconBadge}>
              <TrendingUp size={16} color="#10B981" />
            </View>
            <View>
              <Text style={styles.financeBannerLabel}>
                PRESUPUESTO DE MARCA
              </Text>
              <Text style={styles.financeBannerValue}>
                ${(saveData?.current_budget || 0).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* 2. PRÓXIMO SHOW Y STATS DEL SHOW ANTERIOR */}
      <LastShowSummary
        brandColor={brandColor}
        currentWeek={saveData?.current_week || 1}
        previousShowData={previousShowData}
        onPressPrepareShow={() =>
          router.push({ pathname: "/(game)/show" as any, params: { saveId } })
        }
      />

      {/* 3. CAROUSEL DE NOTICIAS DE LA MARCA */}
      <NewsCarousel news={news} />

      {/* 4. CAMPEONES ACTUALES */}
      <ChampionsWidget
        champions={champions}
        currentWeek={saveData?.current_week || 1}
        brandColor={brandColor}
      />

      {/* 5. RIVALIDADES DESTACADAS */}
      <RivalriesWidget rivalries={rivalries} brandColor={brandColor} />

      {/* 6. FINANZAS SEMANALES (Detalle ampliado si aplican) */}
      {saveData?.enable_finances && (
        <FinancialWidget
          finances={latestFinances}
          currentBudget={saveData?.current_budget || 0}
        />
      )}

      {/* 7. HALL OF FAME & RÉCORDS HISTÓRICOS */}
      <HallOfFameWidget
        highlights={hallOfFameMembers}
        saveId={saveId}
        brandColor={brandColor}
      />

      {/* 8. CENTRO DE COMANDO: ACCIONES RÁPIDAS CIBER-CTA */}
      <Text style={styles.sectionTitle}>CENTRO DE COMANDO</Text>

      <View style={styles.menuGrid}>
        {/* Roster */}
        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.82}
          onPress={() =>
            router.push({
              pathname: "/(game)/roster" as any,
              params: { saveId },
            })
          }
        >
          <View style={styles.menuCardTop}>
            <View
              style={[
                styles.menuIconBadge,
                {
                  backgroundColor: `${brandColor}18`,
                  borderColor: `${brandColor}50`,
                },
              ]}
            >
              <Users size={22} color={brandColor} />
            </View>
            <ChevronRight size={18} color="rgba(255, 255, 255, 0.3)" />
          </View>

          <Text style={styles.menuTitle}>ROSTER</Text>
          <Text style={styles.menuSubtitle}>Contratos y atributos</Text>
        </TouchableOpacity>

        {/* Campeonatos */}
        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.82}
          onPress={() =>
            router.push({
              pathname: "/(game)/championships" as any,
              params: { saveId },
            })
          }
        >
          <View style={styles.menuCardTop}>
            <View
              style={[
                styles.menuIconBadge,
                {
                  backgroundColor: "rgba(255, 215, 0, 0.15)",
                  borderColor: "rgba(255, 215, 0, 0.4)",
                },
              ]}
            >
              <Trophy size={22} color="#FFD700" />
            </View>
            <ChevronRight size={18} color="rgba(255, 255, 255, 0.3)" />
          </View>

          <Text style={styles.menuTitle}>CAMPEONATOS</Text>
          <Text style={styles.menuSubtitle}>Linajes y cinturones</Text>
        </TouchableOpacity>

        {/* Feudos / Rivalidades */}
        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.82}
          onPress={() =>
            router.push({
              pathname: "/(game)/rivalries" as any,
              params: { saveId },
            })
          }
        >
          <View style={styles.menuCardTop}>
            <View
              style={[
                styles.menuIconBadge,
                {
                  backgroundColor: "rgba(229, 9, 20, 0.15)",
                  borderColor: "rgba(229, 9, 20, 0.4)",
                },
              ]}
            >
              <Flame size={22} color="#E50914" />
            </View>
            <ChevronRight size={18} color="rgba(255, 255, 255, 0.3)" />
          </View>

          <Text style={styles.menuTitle}>FEUDOS</Text>
          <Text style={styles.menuSubtitle}>Rivalidades activas</Text>
        </TouchableOpacity>

        {/* Hall of Fame / Finanzas */}
        <TouchableOpacity
          style={styles.menuCard}
          activeOpacity={0.82}
          onPress={() =>
            router.push({
              pathname: saveData?.enable_finances
                ? ("/(game)/finances" as any)
                : ("/(game)/hall-of-fame" as any),
              params: { saveId },
            })
          }
        >
          <View style={styles.menuCardTop}>
            <View
              style={[
                styles.menuIconBadge,
                saveData?.enable_finances
                  ? {
                      backgroundColor: "rgba(16, 185, 129, 0.15)",
                      borderColor: "rgba(16, 185, 129, 0.4)",
                    }
                  : {
                      backgroundColor: "rgba(255, 215, 0, 0.15)",
                      borderColor: "rgba(255, 215, 0, 0.4)",
                    },
              ]}
            >
              {saveData?.enable_finances ? (
                <DollarSign size={22} color="#10B981" />
              ) : (
                <Award size={22} color="#FFD700" />
              )}
            </View>
            <ChevronRight size={18} color="rgba(255, 255, 255, 0.3)" />
          </View>

          <Text style={styles.menuTitle}>
            {saveData?.enable_finances ? "FINANZAS" : "HALL OF FAME"}
          </Text>
          <Text style={styles.menuSubtitle}>
            {saveData?.enable_finances
              ? "Reporte de balance"
              : "Récords e historia"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl + 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: spacing.md,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.5,
  },

  /* Banner de Finanzas Compacto */
  financeBanner: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1.5,
    borderColor: "rgba(16, 185, 129, 0.35)",
    marginBottom: spacing.md,
  },
  financeBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  financeIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  financeBannerLabel: {
    fontSize: 9,
    fontWeight: typography.weights.heavy,
    color: baseColors.textMuted,
    letterSpacing: 1.2,
  },
  financeBannerValue: {
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    color: "#10B981",
    letterSpacing: 1,
    marginTop: 1,
  },

  /* Centro de Comando y CTAs Inferiores */
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 2,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  menuCard: {
    backgroundColor: "rgba(16, 16, 22, 0.85)",
    width: "48%",
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  menuCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  menuIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  menuTitle: {
    color: "#FFFFFF",
    fontSize: typography.sizes.xs + 2,
    fontWeight: typography.weights.heavy,
    letterSpacing: 1.2,
  },
  menuSubtitle: {
    color: baseColors.textMuted,
    fontSize: 10,
    marginTop: 3,
    letterSpacing: 0.5,
  },
});
