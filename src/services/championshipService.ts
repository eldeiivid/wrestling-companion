import { supabase } from "../lib/supabase";

export interface TitleHolder {
  id: string;
  ring_level: number;
  mic: number;
  crowd: string;
  wrestlers?: {
    id: number;
    name: string;
    image_url?: string;
    gender?: string;
  };
}

export interface SaveTitle {
  id: string;
  save_file_id: string;
  championship_id?: number;
  name: string;
  type: string;
  status: string;
  current_defenses: number;
  won_in_week: number;
  holder?: TitleHolder | null;
  holder_2?: TitleHolder | null;
  championships?: {
    id: number;
    name: string;
    image_url?: string;
    type: string;
    category?: string;
    gender?: string;
  } | null;
}

export interface TitleReign {
  id: string;
  save_title_id: string;
  reign_number: number;
  won_week: number;
  lost_week?: number | null;
  successful_defenses: number;
  champion?: TitleHolder | null;
  champion_2?: TitleHolder | null;
}

export interface CrownParams {
  saveTitleId: string;
  saveFileId: string;
  championId: string;
  champion2Id?: string | null;
  currentWeek?: number;
}

export const championshipService = {
  // 1. OBTENER TODOS LOS TÍTULOS DE LA PARTIDA
  getSaveTitles: async (saveFileId: string): Promise<SaveTitle[]> => {
    const { data, error } = await supabase
      .from("save_titles")
      .select(
        `
        *,
        championships (id, name, image_url, type, category, gender),
        holder:holder_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        ),
        holder_2:holder_2_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        )
      `,
      )
      .eq("save_file_id", saveFileId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("❌ Error en getSaveTitles:", error);
      throw new Error(error.message);
    }

    return data || [];
  },

  // 2. OBTENER UN TÍTULO ESPECÍFICO
  getSaveTitleById: async (titleId: string): Promise<SaveTitle> => {
    const { data, error } = await supabase
      .from("save_titles")
      .select(
        `
        *,
        championships (id, name, image_url, type, category, gender),
        holder:holder_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        ),
        holder_2:holder_2_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        )
      `,
      )
      .eq("id", titleId)
      .single();

    if (error) {
      console.error("❌ Error en getSaveTitleById:", error);
      throw new Error(error.message);
    }

    return data;
  },

  // 3. OBTENER HISTORIAL DE REINADOS DEL TÍTULO
  getTitleReigns: async (saveTitleId: string): Promise<TitleReign[]> => {
    const { data, error } = await supabase
      .from("title_reigns")
      .select(
        `
        *,
        champion:champion_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        ),
        champion_2:champion_2_id (
          id, ring_level, mic, crowd,
          wrestlers (id, name, image_url, gender)
        )
      `,
      )
      .eq("save_title_id", saveTitleId)
      .order("won_week", { ascending: false });

    if (error) {
      console.error("❌ Error en getTitleReigns:", error);
      throw new Error(error.message);
    }

    return data || [];
  },

  // 4. CORONAR NUEVO CAMPEÓN
  crownChampion: async (params: CrownParams) => {
    const {
      saveTitleId,
      championId,
      champion2Id = null,
      currentWeek = 1,
    } = params;

    const { count } = await supabase
      .from("title_reigns")
      .select("*", { count: "exact", head: true })
      .eq("save_title_id", saveTitleId);

    const nextReignNumber = (count || 0) + 1;

    await supabase
      .from("title_reigns")
      .update({ lost_week: currentWeek })
      .eq("save_title_id", saveTitleId)
      .is("lost_week", null);

    const { error: reignError } = await supabase.from("title_reigns").insert({
      save_title_id: saveTitleId,
      champion_id: championId,
      champion_2_id: champion2Id,
      reign_number: nextReignNumber,
      won_week: currentWeek,
      successful_defenses: 0,
    });

    if (reignError) {
      console.error("❌ Error al insertar reinado:", reignError);
      throw new Error(reignError.message);
    }

    // 💡 AHORA SÍ ACTUALIZA EL STATUS A "active"
    const { data: updatedTitle, error: titleError } = await supabase
      .from("save_titles")
      .update({
        holder_id: championId,
        holder_2_id: champion2Id,
        status: "active", // 👈 AGREGADO
        current_defenses: 0,
        won_in_week: currentWeek,
      })
      .eq("id", saveTitleId)
      .select()
      .single();

    if (titleError) {
      console.error("❌ Error al actualizar save_titles:", titleError);
      throw new Error(titleError.message);
    }

    return updatedTitle;
  },

  // 5. DEJAR TÍTULO VACANTE
  vacateTitle: async (saveTitleId: string, currentWeek: number = 1) => {
    await supabase
      .from("title_reigns")
      .update({ lost_week: currentWeek })
      .eq("save_title_id", saveTitleId)
      .is("lost_week", null);

    // 💡 AHORA SÍ ACTUALIZA EL STATUS A "vacant"
    const { error } = await supabase
      .from("save_titles")
      .update({
        holder_id: null,
        holder_2_id: null,
        status: "vacant", // 👈 AGREGADO
        current_defenses: 0,
      })
      .eq("id", saveTitleId);

    if (error) {
      console.error("❌ Error al vaciar título:", error);
      throw new Error(error.message);
    }

    return true;
  },
};
