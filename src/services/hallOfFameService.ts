import { supabase } from "../lib/supabase";

export interface HallOfFameItem {
  id: string;
  wrestlerName: string;
  imageUrl?: string | null;
  secondaryName?: string | null; // Para parejas (Tag Teams)
  titleName?: string | null;
  statLabel: string;
  statValue: string | number;
  highlightText?: string;
}

export const hallOfFameService = {
  // 🏆 1. TOP 10 REINADOS MÁS LARGOS (Convertido de semanas a DÍAS: 1 sem = 7 días)
  async getTopLongestReigns(
    saveFileId: string,
    currentWeek: number = 1,
  ): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("title_reigns")
        .select(
          `
          id,
          won_week,
          lost_week,
          reign_number,
          successful_defenses,
          save_title:save_title_id!inner (
            save_file_id,
            name
          ),
          champion:champion_id (
            wrestlers ( name, image_url )
          ),
          champion_2:champion_2_id (
            wrestlers ( name, image_url )
          )
        `,
        )
        .eq("save_title.save_file_id", saveFileId);

      if (error) throw error;
      if (!data) return [];

      const formatted = data
        .map((r: any) => {
          const endWeek = r.lost_week || currentWeek;
          const weeksDuration = Math.max(1, endWeek - r.won_week);
          const daysDuration = weeksDuration * 7; // 🗓️ Conversión a Días

          const champ1Obj = Array.isArray(r.champion?.wrestlers)
            ? r.champion?.wrestlers[0]
            : r.champion?.wrestlers;
          const champ2Obj = Array.isArray(r.champion_2?.wrestlers)
            ? r.champion_2?.wrestlers[0]
            : r.champion_2?.wrestlers;

          return {
            id: r.id,
            wrestlerName: champ1Obj?.name || "Desconocido",
            imageUrl: champ1Obj?.image_url || null,
            secondaryName: champ2Obj?.name || null,
            titleName: r.save_title?.name || "Campeonato",
            statLabel: "Días como Campeón",
            statValue: `${daysDuration} días`,
            highlightText: `Reinado #${r.reignNumber || r.reign_number} • ${r.successful_defenses || 0} defensas (${weeksDuration} sem.)`,
            rawDays: daysDuration,
          };
        })
        .sort((a, b) => b.rawDays - a.rawDays)
        .slice(0, 10);

      return formatted;
    } catch (err: any) {
      console.error("❌ Error en getTopLongestReigns:", err.message);
      return [];
    }
  },

  // 🛡️ 2. TOP 10 MÁS DEFENSAS EXITOSAS
  async getTopTitleDefenses(saveFileId: string): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("title_reigns")
        .select(
          `
          id,
          reign_number,
          successful_defenses,
          save_title:save_title_id!inner (
            save_file_id,
            name
          ),
          champion:champion_id (
            wrestlers ( name, image_url )
          ),
          champion_2:champion_2_id (
            wrestlers ( name, image_url )
          )
        `,
        )
        .eq("save_title.save_file_id", saveFileId)
        .gt("successful_defenses", 0)
        .order("successful_defenses", { ascending: false })
        .limit(10);

      if (error) throw error;
      if (!data) return [];

      return data.map((r: any) => {
        const champ1Obj = Array.isArray(r.champion?.wrestlers)
          ? r.champion?.wrestlers[0]
          : r.champion?.wrestlers;
        const champ2Obj = Array.isArray(r.champion_2?.wrestlers)
          ? r.champion_2?.wrestlers[0]
          : r.champion_2?.wrestlers;

        return {
          id: r.id,
          wrestlerName: champ1Obj?.name || "Desconocido",
          imageUrl: champ1Obj?.image_url || null,
          secondaryName: champ2Obj?.name || null,
          titleName: r.save_title?.name || "Campeonato",
          statLabel: "Defensas Exitosas",
          statValue: `${r.successful_defenses} defensas`,
          highlightText: `Reinado #${r.reign_number}`,
        };
      });
    } catch (err: any) {
      console.error("❌ Error en getTopTitleDefenses:", err.message);
      return [];
    }
  },

  // 🥊 3. TOP 10 VICTORIAS TOTALES EN LA PARTIDA
  async getTopWins(saveFileId: string): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("save_roster")
        .select(
          `
          id,
          wins,
          losses,
          wrestlers ( name, image_url )
        `,
        )
        .eq("save_file_id", saveFileId)
        .gt("wins", 0)
        .order("wins", { ascending: false })
        .limit(10);

      if (error) throw error;
      if (!data) return [];

      return data.map((r: any) => {
        const wObj = Array.isArray(r.wrestlers) ? r.wrestlers[0] : r.wrestlers;
        const total = (r.wins || 0) + (r.losses || 0);
        const winRate =
          total > 0 ? Math.round(((r.wins || 0) / total) * 100) : 0;

        return {
          id: r.id,
          wrestlerName: wObj?.name || "Luchador",
          imageUrl: wObj?.image_url || null,
          statLabel: "Victorias Totales",
          statValue: `${r.wins}W`,
          highlightText: `Récord: ${r.wins}W - ${r.losses || 0}L (${winRate}% efectividad)`,
        };
      });
    } catch (err: any) {
      console.error("❌ Error en getTopWins:", err.message);
      return [];
    }
  },

  // ⭐ 4. TOP 10 MAIN EVENTS EN WRESTLEMANIA (Semanas múltiples de 50)
  async getTopWrestleManiaMainEvents(
    saveFileId: string,
  ): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("segment_participants")
        .select(
          `
          id,
          wrestler_id,
          save_roster:wrestler_id (
            id,
            wrestlers ( name, image_url )
          ),
          segment:segment_id!inner (
            game_id,
            week_number,
            match_details!inner ( is_main_event )
          )
        `,
        )
        .eq("segment.game_id", saveFileId)
        .eq("segment.match_details.is_main_event", true);

      if (error) throw error;
      if (!data) return [];

      const wmParticipants = data.filter(
        (sp: any) => sp.segment?.week_number % 50 === 0,
      );

      const countsMap = new Map<
        string,
        { name: string; img: string | null; count: number }
      >();

      wmParticipants.forEach((sp: any) => {
        const rObj = Array.isArray(sp.save_roster)
          ? sp.save_roster[0]
          : sp.save_roster;
        const wObj = Array.isArray(rObj?.wrestlers)
          ? rObj?.wrestlers[0]
          : rObj?.wrestlers;
        const name = wObj?.name || "Luchador";
        const img = wObj?.image_url || null;

        if (!countsMap.has(name)) {
          countsMap.set(name, { name, img, count: 0 });
        }
        countsMap.get(name)!.count += 1;
      });

      const sorted = Array.from(countsMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return sorted.map((item, idx) => ({
        id: `wm-me-${idx}`,
        wrestlerName: item.name,
        imageUrl: item.img,
        statLabel: "Main Events WrestleMania",
        statValue: `${item.count} ME`,
        highlightText: "Estelarista de Evento Magno",
      }));
    } catch (err: any) {
      console.error("❌ Error en getTopWrestleManiaMainEvents:", err.message);
      return [];
    }
  },

  // ⛓️ 5. TOP 10 VICTORIAS EN ELIMINATION CHAMBER
  async getTopEliminationChamberWinners(
    saveFileId: string,
  ): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("segment_participants")
        .select(
          `
          id,
          is_winner,
          save_roster:wrestler_id (
            wrestlers ( name, image_url )
          ),
          segment:segment_id!inner (
            game_id,
            match_details!inner ( stipulation_id )
          )
        `,
        )
        .eq("segment.game_id", saveFileId)
        .eq("segment.match_details.stipulation_id", "elimination_chamber")
        .eq("is_winner", true);

      if (error) throw error;
      if (!data) return [];

      const countsMap = new Map<
        string,
        { name: string; img: string | null; count: number }
      >();

      data.forEach((sp: any) => {
        const rObj = Array.isArray(sp.save_roster)
          ? sp.save_roster[0]
          : sp.save_roster;
        const wObj = Array.isArray(rObj?.wrestlers)
          ? rObj?.wrestlers[0]
          : rObj?.wrestlers;
        const name = wObj?.name || "Luchador";
        const img = wObj?.image_url || null;

        if (!countsMap.has(name)) {
          countsMap.set(name, { name, img, count: 0 });
        }
        countsMap.get(name)!.count += 1;
      });

      const sorted = Array.from(countsMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return sorted.map((item, idx) => ({
        id: `ec-win-${idx}`,
        wrestlerName: item.name,
        imageUrl: item.img,
        statLabel: "Victorias en Camara",
        statValue: `${item.count} Vic.`,
        highlightText: "Ganador de la Cámara de la Eliminación",
      }));
    } catch (err: any) {
      console.error(
        "❌ Error en getTopEliminationChamberWinners:",
        err.message,
      );
      return [];
    }
  },

  // 💼 6. TOP 10 VICTORIAS EN MONEY IN THE BANK (Ladder + 6-Way u 8-Way)
  async getTopMitbWinners(saveFileId: string): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("segment_participants")
        .select(
          `
          id,
          is_winner,
          save_roster:wrestler_id (
            wrestlers ( name, image_url )
          ),
          segment:segment_id!inner (
            game_id,
            match_details!inner ( stipulation_id, match_format_id )
          )
        `,
        )
        .eq("segment.game_id", saveFileId)
        .eq("segment.match_details.stipulation_id", "ladder")
        .in("segment.match_details.match_format_id", [
          "6_way",
          "8_way",
          "6way",
          "8way",
          "6-way",
          "8-way",
        ])
        .eq("is_winner", true);

      if (error) throw error;
      if (!data) return [];

      const countsMap = new Map<
        string,
        { name: string; img: string | null; count: number }
      >();

      data.forEach((sp: any) => {
        const rObj = Array.isArray(sp.save_roster)
          ? sp.save_roster[0]
          : sp.save_roster;
        const wObj = Array.isArray(rObj?.wrestlers)
          ? rObj?.wrestlers[0]
          : rObj?.wrestlers;
        const name = wObj?.name || "Luchador";
        const img = wObj?.image_url || null;

        if (!countsMap.has(name)) {
          countsMap.set(name, { name, img, count: 0 });
        }
        countsMap.get(name)!.count += 1;
      });

      const sorted = Array.from(countsMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return sorted.map((item, idx) => ({
        id: `mitb-win-${idx}`,
        wrestlerName: item.name,
        imageUrl: item.img,
        statLabel: "Maletines MITB",
        statValue: `${item.count} Vic.`,
        highlightText: "Ganador de Money in the Bank",
      }));
    } catch (err: any) {
      console.error("❌ Error en getTopMitbWinners:", err.message);
      return [];
    }
  },

  // 🌟 7. TOP 10 LUCHADORES CON MÁS LUCHAS DE 4, 4.5 Y 5 ESTRELLAS
  async getTopStarMatches(saveFileId: string): Promise<HallOfFameItem[]> {
    try {
      const { data, error } = await supabase
        .from("segment_participants")
        .select(
          `
          id,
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

      if (error) throw error;
      if (!data) return [];

      const countsMap = new Map<
        string,
        {
          name: string;
          img: string | null;
          count4Star: number;
          count4HalfStar: number;
          count5Star: number;
          total4Plus: number;
        }
      >();

      data.forEach((sp: any) => {
        const rObj = Array.isArray(sp.save_roster)
          ? sp.save_roster[0]
          : sp.save_roster;
        const wObj = Array.isArray(rObj?.wrestlers)
          ? rObj?.wrestlers[0]
          : rObj?.wrestlers;
        const name = wObj?.name || "Luchador";
        const img = wObj?.image_url || null;
        const rating = Number(sp.segment?.rating || 0);

        if (!countsMap.has(name)) {
          countsMap.set(name, {
            name,
            img,
            count4Star: 0,
            count4HalfStar: 0,
            count5Star: 0,
            total4Plus: 0,
          });
        }

        const stats = countsMap.get(name)!;
        stats.total4Plus += 1;

        if (rating >= 5.0) {
          stats.count5Star += 1;
        } else if (rating >= 4.5) {
          stats.count4HalfStar += 1;
        } else if (rating >= 4.0) {
          stats.count4Star += 1;
        }
      });

      const sorted = Array.from(countsMap.values())
        .sort((a, b) => {
          if (b.count5Star !== a.count5Star) return b.count5Star - a.count5Star;
          if (b.count4HalfStar !== a.count4HalfStar)
            return b.count4HalfStar - a.count4HalfStar;
          return b.total4Plus - a.total4Plus;
        })
        .slice(0, 10);

      return sorted.map((item, idx) => ({
        id: `star-match-${idx}`,
        wrestlerName: item.name,
        imageUrl: item.img,
        statLabel: "Luchas 4⭐ o +",
        statValue: `${item.total4Plus} luchas`,
        highlightText: `⭐5.0: ${item.count5Star} | ⭐4.5: ${item.count4HalfStar} | ⭐4.0: ${item.count4Star}`,
      }));
    } catch (err: any) {
      console.error("❌ Error en getTopStarMatches:", err.message);
      return [];
    }
  },
};
