import { supabase } from "../lib/supabase";

export interface RosterWrestlerItem {
  id: string; // save_roster.id
  save_file_id: string;
  wrestler_id: number;
  ring_level: number;
  mic: number;
  secondary_class?: string;
  main_class?: string;
  crowd: string;
  status: string;
  contract_weeks_left: number;
  wins: number;
  losses: number;
  wrestlers: {
    id: number;
    name: string;
    image_url?: string;
    gender: string;
    main_class?: string;
  };
  // Campos calculados para la vista
  activeTitle?: {
    name: string;
    type: string;
  } | null;
  activeRivalry?: {
    id: string;
    level: number;
    opponentName: string;
  } | null;
}

export const rosterService = {
  // 🤼‍♂️ Obtener todo el Roster enriquecido con Títulos y Rivalidades
  async getFullRoster(saveFileId: string): Promise<RosterWrestlerItem[]> {
    try {
      // 1. Consultar save_roster uniendo wrestlers
      const { data: rosterData, error: rosterError } = await supabase
        .from("save_roster")
        .select(
          `
          id,
          save_file_id,
          wrestler_id,
          ring_level,
          mic,
          secondary_class,
          main_class,
          crowd,
          status,
          contract_weeks_left,
          wins,
          losses,
          wrestlers (
            id,
            name,
            image_url,
            gender
          )
        `,
        )
        .eq("save_file_id", saveFileId)
        .eq("status", "active");

      if (rosterError) throw rosterError;
      if (!rosterData || rosterData.length === 0) return [];

      // 2. Consultar Títulos activos para identificar campeones
      const { data: titlesData } = await supabase
        .from("save_titles")
        .select("id, name, type, holder_id, holder_2_id")
        .eq("save_file_id", saveFileId);

      const titleMap = new Map<string, { name: string; type: string }>();
      (titlesData || []).forEach((t: any) => {
        if (t.holder_id)
          titleMap.set(t.holder_id, { name: t.name, type: t.type });
        if (t.holder_2_id)
          titleMap.set(t.holder_2_id, { name: t.name, type: t.type });
      });

      // 3. Consultar Rivalidades activas y sus participantes
      const { data: rivalriesData } = await supabase
        .from("rivalries")
        .select(
          `
          id,
          level,
          is_active,
          rivalry_participants (
            roster_id,
            side,
            roster:roster_id (
              wrestlers ( name )
            )
          )
        `,
        )
        .eq("save_file_id", saveFileId)
        .eq("is_active", true);

      const rivalryMap = new Map<
        string,
        { id: string; level: number; opponentName: string }
      >();

      (rivalriesData || []).forEach((riv: any) => {
        const parts: any[] = riv.rivalry_participants || [];
        parts.forEach((p: any) => {
          if (!p.roster_id) return;

          // Buscar el oponente del bando contrario
          const opponent = parts.find((op: any) => op.side !== p.side);

          let oppName = "Rival";
          if (opponent?.roster) {
            const rosterObj = Array.isArray(opponent.roster)
              ? opponent.roster[0]
              : opponent.roster;

            if (rosterObj?.wrestlers) {
              const wrestlerObj = Array.isArray(rosterObj.wrestlers)
                ? rosterObj.wrestlers[0]
                : rosterObj.wrestlers;

              if (wrestlerObj?.name) {
                oppName = wrestlerObj.name;
              }
            }
          }

          rivalryMap.set(p.roster_id, {
            id: riv.id,
            level: riv.level,
            opponentName: oppName,
          });
        });
      });

      // 4. Mapear y unificar datos
      return rosterData.map((item: any) => {
        const wrestlerObj = Array.isArray(item.wrestlers)
          ? item.wrestlers[0]
          : item.wrestlers;

        return {
          ...item,
          wrestlers: wrestlerObj,
          activeTitle: titleMap.get(item.id) || null,
          activeRivalry: rivalryMap.get(item.id) || null,
        };
      });
    } catch (err: any) {
      console.error("❌ Error en rosterService.getFullRoster:", err.message);
      return [];
    }
  },

  // 🚪 5. LIBERAR / DESPEDIR LUCHADOR CON CONSOLE.LOGS DE DIAGNÓSTICO
  async releaseWrestler(
    saveFileId: string,
    rosterId: string,
    currentWeek: number,
  ): Promise<void> {
    try {
      console.log(
        `🧹 [ROSTER SERVICE] Liberando ID de roster: ${rosterId} en save: ${saveFileId}`,
      );

      // A) Vaciar títulos donde sea holder_1
      const { error: err1 } = await supabase
        .from("save_titles")
        .update({ holder_id: null, status: "vacant", current_defenses: 0 })
        .eq("save_file_id", saveFileId)
        .eq("holder_id", rosterId);

      if (err1) throw err1;

      // B) Vaciar títulos donde sea holder_2 (Tag Team)
      const { error: err2 } = await supabase
        .from("save_titles")
        .update({ holder_2_id: null, status: "vacant", current_defenses: 0 })
        .eq("save_file_id", saveFileId)
        .eq("holder_2_id", rosterId);

      if (err2) throw err2;

      // C) Cerrar reinados activos en title_reigns
      await supabase
        .from("title_reigns")
        .update({ lost_week: currentWeek })
        .eq("champion_id", rosterId)
        .is("lost_week", null);

      await supabase
        .from("title_reigns")
        .update({ lost_week: currentWeek })
        .eq("champion_2_id", rosterId)
        .is("lost_week", null);

      // D) Finalizar rivalidades activas
      const { data: feudsData } = await supabase
        .from("rivalry_participants")
        .select("rivalry_id")
        .eq("roster_id", rosterId);

      if (feudsData && feudsData.length > 0) {
        const feudIds = feudsData.map((f: any) => f.rivalry_id);
        await supabase
          .from("rivalries")
          .update({ is_active: false, ends_at_week: currentWeek })
          .in("id", feudIds);
      }

      // E) Cambiar estatus a 'released' en save_roster
      const { error: releaseErr } = await supabase
        .from("save_roster")
        .update({ status: "released" })
        .eq("id", rosterId);

      if (releaseErr) throw releaseErr;

      console.log(
        "✅ [ROSTER SERVICE] ¡Luchador liberado y títulos dejados vacantes!",
      );
    } catch (err: any) {
      console.error("❌ Error en releaseWrestler:", err.message);
      throw new Error(err.message || "No se pudo liberar al luchador.");
    }
  },
};
