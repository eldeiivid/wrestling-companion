import { supabase } from "../lib/supabase";

export interface SaveNewsItem {
  id: string;
  save_file_id: string;
  week_number: number;
  season: number;
  type: string;
  metadata: Record<string, any>;
  is_read: boolean;
  created_at: string;
}

export const dashboardService = {
  // 📰 1. Obtener las noticias más recientes de la partida
  async getLatestNews(saveFileId: string, limit = 10): Promise<SaveNewsItem[]> {
    const { data, error } = await supabase
      .from("save_news")
      .select("*")
      .eq("save_file_id", saveFileId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Error obteniendo noticias:", error.message);
      return [];
    }

    return data || [];
  },

  // 📰 2. Insertar una nueva noticia
  async createNews(news: {
    save_file_id: string;
    week_number: number;
    season?: number;
    type: string;
    metadata: Record<string, any>;
  }) {
    const { data, error } = await supabase
      .from("save_news")
      .insert([
        {
          save_file_id: news.save_file_id,
          week_number: news.week_number,
          season: news.season || 1,
          type: news.type,
          metadata: news.metadata,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error creando noticia:", error.message);
      throw error;
    }

    return data;
  },

  // 📊 3. Resumen del Show Anterior
  async getPreviousShowSummary(saveFileId: string, previousWeek: number) {
    if (previousWeek < 1) return null;

    const { data: segments, error } = await supabase
      .from("booking_segments")
      .select(
        `
        id,
        week_number,
        segment_order,
        type,
        rating,
        notes,
        match_details (
          is_title_match,
          finish_type,
          winner_team_number
        ),
        segment_participants (
          wrestler_id,
          is_winner,
          team_number,
          role,
          save_roster (
            wrestlers (
              name,
              image_url
            )
          )
        )
      `,
      )
      .eq("game_id", saveFileId)
      .eq("week_number", previousWeek)
      .order("segment_order", { ascending: true });

    if (error || !segments || segments.length === 0) return null;

    const ratedSegments = segments.filter((s) => s.rating !== null);
    const avgRating =
      ratedSegments.length > 0
        ? ratedSegments.reduce((acc, curr) => acc + Number(curr.rating), 0) /
          ratedSegments.length
        : 0;

    const opener = segments[0];
    const mainEvent = segments[segments.length - 1];

    const titleMatchesCount = segments.filter(
      (s) => s.match_details && s.match_details[0]?.is_title_match,
    ).length;

    return {
      week: previousWeek,
      avgRating: avgRating.toFixed(1),
      totalSegments: segments.length,
      opener,
      mainEvent,
      titleMatchesCount,
      segments,
    };
  },

  // 🏆 4. Obtener los campeones actuales ordenados por categoría
  async getCurrentChampions(saveFileId: string) {
    try {
      const { data: titles, error } = await supabase
        .from("save_titles")
        .select(
          `
    id,
    name,
    type,
    status,
    current_defenses,
    won_in_week,
    holder_id,
    holder_2_id,
    title_reigns (
      reign_number,
      won_week,
      successful_defenses
    )
  `,
        )
        .eq("save_file_id", saveFileId);

      if (error || !titles || titles.length === 0) {
        if (error) console.error("Error cargando save_titles:", error.message);
        return [];
      }

      const rosterIds = titles
        .flatMap((t) => [t.holder_id, t.holder_2_id])
        .filter(Boolean);

      let rosterMap: Record<string, any> = {};
      if (rosterIds.length > 0) {
        const { data: rosterData } = await supabase
          .from("save_roster")
          .select(
            `
            id,
            wrestlers (
              name,
              image_url
            )
          `,
          )
          .in("id", rosterIds);

        if (rosterData) {
          rosterData.forEach((item) => {
            rosterMap[item.id] = item;
          });
        }
      }

      const formattedTitles = titles.map((title) => ({
        ...title,
        holder: title.holder_id ? rosterMap[title.holder_id] : null,
        holder_2: title.holder_2_id ? rosterMap[title.holder_2_id] : null,
      }));

      const categoryOrder: Record<string, number> = {
        world: 1,
        midcard: 2,
        tag: 3,
        other: 4,
      };

      return formattedTitles.sort((a, b) => {
        const orderA = categoryOrder[a.type?.toLowerCase()] || 99;
        const orderB = categoryOrder[b.type?.toLowerCase()] || 99;
        return orderA - orderB;
      });
    } catch (err: any) {
      console.error("💥 Catch en getCurrentChampions:", err.message);
      return [];
    }
  },

  // 🔥 5. Obtener rivalidades activas
  async getActiveRivalries(saveFileId: string) {
    try {
      const { data: rivalries, error } = await supabase
        .from("rivalries")
        .select(
          `
          id,
          type,
          level,
          is_active,
          weeks_active,
          created_at_week,
          rivalry_participants (
            id,
            side,
            roster:roster_id (
              id,
              wrestlers (
                name,
                image_url
              )
            )
          )
        `,
        )
        .eq("save_file_id", saveFileId)
        .eq("is_active", true)
        .order("level", { ascending: false });

      if (error) {
        console.error("❌ Error en getActiveRivalries:", error.message);
        return [];
      }

      return (rivalries || []).map((r) => {
        const sideA =
          r.rivalry_participants?.filter((p) => p.side === "A") || [];
        const sideB =
          r.rivalry_participants?.filter((p) => p.side === "B") || [];

        return {
          id: r.id,
          type: r.type,
          level: r.level,
          weeksActive: r.weeks_active,
          sideA,
          sideB,
        };
      });
    } catch (err: any) {
      console.error("💥 Catch en getActiveRivalries:", err.message);
      return [];
    }
  },

  // 💰 6. Obtener resumen financiero del último show
  async getLatestFinances(saveFileId: string, weekNumber: number) {
    try {
      const { data, error } = await supabase
        .from("weekly_finances")
        .select("*")
        .eq("save_file_id", saveFileId)
        .eq("week_number", weekNumber)
        .maybeSingle();

      if (error) {
        console.error("Error obteniendo finanzas:", error.message);
        return null;
      }

      return data;
    } catch (err: any) {
      console.error("💥 Catch en getLatestFinances:", err.message);
      return null;
    }
  },

  // 🏛️ 7. Obtener récords destacados para el Hall of Fame Widget (Actualizado con Días y Luchas ⭐4+)
  async getHallOfFameMembers(saveFileId: string) {
    try {
      const highlights: any[] = [];

      // 0. Obtener la semana actual de la partida
      const { data: saveFile } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", saveFileId)
        .maybeSingle();

      const currentWeek = saveFile?.current_week || 1;

      // 1. Obtener los títulos de esta partida
      const { data: titles } = await supabase
        .from("save_titles")
        .select("id, name")
        .eq("save_file_id", saveFileId);

      if (titles && titles.length > 0) {
        const titleIds = titles.map((t) => t.id);
        const titleMap = new Map(titles.map((t) => [t.id, t.name]));

        // 2. Obtener los reinados
        const { data: reigns } = await supabase
          .from("title_reigns")
          .select(
            `
            reign_number,
            won_week,
            lost_week,
            successful_defenses,
            save_title_id,
            champion:champion_id (
              wrestlers ( name, image_url )
            )
          `,
          )
          .in("save_title_id", titleIds);

        if (reigns && reigns.length > 0) {
          // A. Mayor número de defensas en un solo reinado
          const topDefenses = [...reigns].sort(
            (a, b) =>
              (b.successful_defenses || 0) - (a.successful_defenses || 0),
          )[0];

          if (topDefenses && topDefenses.successful_defenses > 0) {
            const championObj: any = Array.isArray(topDefenses.champion)
              ? topDefenses.champion[0]
              : topDefenses.champion;
            const wrestlerObj: any = Array.isArray(championObj?.wrestlers)
              ? championObj?.wrestlers[0]
              : championObj?.wrestlers;

            highlights.push({
              id: "record-defenses",
              title: "Más Defensas (1 Reinado)",
              icon: "🛡️",
              wrestlerName: wrestlerObj?.name || "Desconocido",
              imageUrl: wrestlerObj?.image_url,
              statValue: `${topDefenses.successful_defenses} defensas`,
              detailText: titleMap.get(topDefenses.save_title_id) || "Título",
            });
          }

          // B. Reinado más largo CONVERTIMOS A DÍAS (1 sem = 7 días)
          const topWeeks = [...reigns].sort((a, b) => {
            const endA = a.lost_week ?? currentWeek;
            const endB = b.lost_week ?? currentWeek;
            const weeksA = Math.max(1, endA - a.won_week);
            const weeksB = Math.max(1, endB - b.won_week);
            return weeksB - weeksA;
          })[0];

          if (topWeeks) {
            const endWeek = topWeeks.lost_week ?? currentWeek;
            const lengthWeeks = Math.max(1, endWeek - topWeeks.won_week);
            const lengthDays = lengthWeeks * 7; // 🗓️ Conversión a Días

            const championObj: any = Array.isArray(topWeeks.champion)
              ? topWeeks.champion[0]
              : topWeeks.champion;
            const wrestlerObj: any = Array.isArray(championObj?.wrestlers)
              ? championObj?.wrestlers[0]
              : championObj?.wrestlers;

            highlights.push({
              id: "record-days",
              title: "Reinado más Largo",
              icon: "👑",
              wrestlerName: wrestlerObj?.name || "Desconocido",
              imageUrl: wrestlerObj?.image_url,
              statValue: `${lengthDays} días`,
              detailText: `${titleMap.get(topWeeks.save_title_id) || "Título"} ${topWeeks.lost_week ? "(Finalizado)" : "(En curso)"}`,
            });
          }
        }
      }

      // C. Luchador con más victorias acumuladas
      const { data: topWinsRoster } = await supabase
        .from("save_roster")
        .select(
          `
          wins,
          wrestlers ( name, image_url )
        `,
        )
        .eq("save_file_id", saveFileId)
        .order("wins", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (topWinsRoster && topWinsRoster.wins > 0) {
        const wrestlerObj: any = Array.isArray(topWinsRoster.wrestlers)
          ? topWinsRoster.wrestlers[0]
          : topWinsRoster.wrestlers;

        highlights.push({
          id: "record-wins",
          title: "Más Victorias Totales",
          icon: "🥊",
          wrestlerName: wrestlerObj?.name || "Desconocido",
          imageUrl: wrestlerObj?.image_url,
          statValue: `${topWinsRoster.wins} victorias`,
          detailText: "Líder del Roster",
        });
      }

      // D. Luchador con más luchas de 4⭐ o más
      const { data: starMatches } = await supabase
        .from("segment_participants")
        .select(
          `
          save_roster:wrestler_id (
            wrestlers ( name, image_url )
          ),
          segment:segment_id!inner (
            game_id,
            rating,
            type
          )
        `,
        )
        .eq("segment.game_id", saveFileId)
        .eq("segment.type", "MATCH")
        .gte("segment.rating", 4.0);

      if (starMatches && starMatches.length > 0) {
        const countsMap = new Map<
          string,
          { name: string; img: string | null; count: number }
        >();

        starMatches.forEach((sp: any) => {
          const rObj = Array.isArray(sp.save_roster)
            ? sp.save_roster[0]
            : sp.save_roster;
          const wObj = Array.isArray(rObj?.wrestlers)
            ? rObj?.wrestlers[0]
            : rObj?.wrestlers;
          const name = wObj?.name;
          const img = wObj?.image_url || null;

          if (name) {
            if (!countsMap.has(name))
              countsMap.set(name, { name, img, count: 0 });
            countsMap.get(name)!.count += 1;
          }
        });

        const topStarWrestler = Array.from(countsMap.values()).sort(
          (a, b) => b.count - a.count,
        )[0];

        if (topStarWrestler) {
          highlights.push({
            id: "record-stars",
            title: "Más Luchas 4⭐ o +",
            icon: "🌟",
            wrestlerName: topStarWrestler.name,
            imageUrl: topStarWrestler.img,
            statValue: `${topStarWrestler.count} combates`,
            detailText: "Máximo Calidad In-Ring",
          });
        }
      }

      return highlights;
    } catch (err: any) {
      console.error("💥 Catch en getHallOfFameMembers:", err.message);
      return [];
    }
  },
};
