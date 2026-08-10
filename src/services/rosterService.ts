import { supabase } from "../lib/supabase";
import { DEFAULT_BRAND_COLOR } from "@/theme";

export interface RosterWrestlerItem {
  id: string; // UUID de save_roster.id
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
  brandColor?: string; // 👈 Color dinámico inyectado por ítem
  wrestlers: {
    id: number;
    name: string;
    image_url?: string;
    gender: string;
    main_class?: string;
  };
  activeTitle?: {
    name: string;
    type: string;
    image_url?: string;
  } | null;
  activeRivalry?: {
    id: string;
    level: number;
    opponentName: string;
  } | null;
}

export const rosterService = {
  // 🤼‍♂️ Obtener todo el Roster enriquecido como un ARREGLO directo
  async getFullRoster(saveFileId: string): Promise<RosterWrestlerItem[]> {
    try {
      // 1. Obtener la marca y su color corporativo
      const { data: saveFileRecord } = await supabase
        .from("save_files")
        .select(
          `
          brands (
            primary_color
          )
        `,
        )
        .eq("id", saveFileId)
        .single();

      const brandObj = Array.isArray(saveFileRecord?.brands)
        ? saveFileRecord?.brands[0]
        : saveFileRecord?.brands;

      const brandColor = brandObj?.primary_color || DEFAULT_BRAND_COLOR;

      // 2. Consultar save_roster uniendo wrestlers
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

      // 3. Consultar Títulos activos uniendo a championships
      const { data: titlesData, error: titlesError } = await supabase
        .from("save_titles")
        .select(
          `
          id, 
          name, 
          type, 
          holder_id, 
          holder_2_id,
          championships (
            image_url
          )
        `,
        )
        .eq("save_file_id", saveFileId);

      if (titlesError) {
        console.error("Error consultando save_titles:", titlesError.message);
      }

      const titleMap = new Map<
        string,
        { name: string; type: string; image_url?: string }
      >();

      (titlesData || []).forEach((t: any) => {
        const champImg = Array.isArray(t.championships)
          ? t.championships[0]?.image_url
          : t.championships?.image_url;

        const titleInfo = {
          name: t.name,
          type: t.type,
          image_url: champImg,
        };

        if (t.holder_id) titleMap.set(String(t.holder_id), titleInfo);
        if (t.holder_2_id) titleMap.set(String(t.holder_2_id), titleInfo);
      });

      // 4. Consultar Rivalidades activas y sus participantes
      const { data: rivalriesData, error: rivalriesError } = await supabase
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

      if (rivalriesError) {
        console.error("Error consultando rivalries:", rivalriesError.message);
      }

      const rivalryMap = new Map<
        string,
        { id: string; level: number; opponentName: string }
      >();

      (rivalriesData || []).forEach((riv: any) => {
        const parts: any[] = riv.rivalry_participants || [];
        parts.forEach((p: any) => {
          if (!p.roster_id) return;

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

          rivalryMap.set(String(p.roster_id), {
            id: riv.id,
            level: riv.level,
            opponentName: oppName,
          });
        });
      });

      // 5. Mapear devolviendo un ARRAY plano de RosterWrestlerItem
      return rosterData.map((item: any) => {
        const wrestlerObj = Array.isArray(item.wrestlers)
          ? item.wrestlers[0]
          : item.wrestlers;

        const rosterUUID = String(item.id);

        return {
          ...item,
          brandColor, // 👈 Inyectamos el color corporativo en cada elemento
          wrestlers: wrestlerObj,
          activeTitle: titleMap.get(rosterUUID) || null,
          activeRivalry: rivalryMap.get(rosterUUID) || null,
        };
      });
    } catch (err: any) {
      console.error("❌ Error en rosterService.getFullRoster:", err.message);
      return [];
    }
  },

  // 🚪 6. LIBERAR / DESPEDIR LUCHADOR
  async releaseWrestler(
    saveFileIdOrRosterId: string,
    maybeRosterId?: string,
    maybeCurrentWeek?: number,
  ): Promise<void> {
    try {
      let saveFileId = "";
      let rosterId = "";
      let currentWeek = 1;

      if (!maybeRosterId) {
        rosterId = saveFileIdOrRosterId;
        const { data: rosterRecord, error: rosterErr } = await supabase
          .from("save_roster")
          .select("save_file_id")
          .eq("id", rosterId)
          .single();

        if (rosterErr) throw rosterErr;
        saveFileId = rosterRecord.save_file_id;

        const { data: saveFile } = await supabase
          .from("save_files")
          .select("current_week")
          .eq("id", saveFileId)
          .single();

        currentWeek = saveFile?.current_week || 1;
      } else {
        saveFileId = saveFileIdOrRosterId;
        rosterId = maybeRosterId;
        currentWeek = maybeCurrentWeek || 1;
      }

      await supabase
        .from("save_titles")
        .update({ holder_id: null, status: "vacant", current_defenses: 0 })
        .eq("save_file_id", saveFileId)
        .eq("holder_id", rosterId);

      await supabase
        .from("save_titles")
        .update({ holder_2_id: null, status: "vacant", current_defenses: 0 })
        .eq("save_file_id", saveFileId)
        .eq("holder_2_id", rosterId);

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

      const { error: releaseErr } = await supabase
        .from("save_roster")
        .update({ status: "released" })
        .eq("id", rosterId);

      if (releaseErr) throw releaseErr;
    } catch (error: any) {
      console.error("❌ Error en releaseWrestler:", error.message);
      throw new Error(error.message || "No se pudo liberar al luchador.");
    }
  },
};
