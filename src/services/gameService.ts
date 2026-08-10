import { supabase } from "../lib/supabase";

export type Brand = {
  id: number;
  name: string;
  logo_url: string;
  primary_color: string;
  background_url?: string;
};

export type GeneralManager = {
  id: number;
  name: string;
  image_url: string;
};

export type SaveFile = {
  id: string;
  name: string;
  brand_id: number;
  gm_id: number;
  enable_finances: boolean;
  initial_budget: number;
  current_budget: number;
  current_week: number;
  season: number;
  brands?: Brand;
  general_managers?: GeneralManager;
};

// Draft
export type Wrestler = {
  id: number;
  name: string;
  gender: string;
  main_class: string;
  crowd: string;
  ring_level: number;
  mic: number;
  image_url: string;
  status?: string;
};

export type SaveRosterItem = {
  id: string;
  save_file_id: string;
  wrestler_id: number;
  ring_level: number;
  mic: number;
  secondary_class?: string;
  crowd: string;
  status: string;
  contract_weeks: number;
  contract_weeks_left: number;
  wrestlers?: Wrestler;
};

// Championship
export type Championship = {
  id: number;
  name: string;
  category?: string;
  type?: string;
  gender?: string;
  is_mitb?: boolean;
  image_url?: string;
};

export type SaveTitleItem = {
  id: string;
  save_file_id: string;
  championship_id: number;
  name: string;
  type: string;
  holder_id?: string | null;
  status: string;
  current_defenses: number;
  won_in_week: number;
  championships?: Championship;
  save_roster?: {
    id: string;
    wrestlers?: Wrestler;
  };
};

export type SavePreviewData = {
  rosterCount: number;
  titles: SaveTitleItem[];
};

export const gameService = {
  async getCatalogData() {
    try {
      const { data: brands, error: brandsError } = await supabase
        .from("brands")
        .select("*");
      if (brandsError) console.error("Error fetching brands:", brandsError);

      const { data: gms, error: gmsError } = await supabase
        .from("general_managers")
        .select("*");
      if (gmsError) console.error("Error fetching gms:", gmsError);

      return { brands: brands || [], gms: gms || [] };
    } catch (e) {
      console.error("Catch getCatalogData:", e);
      return { brands: [], gms: [] };
    }
  },

  async getUserSaveFiles(userId: string) {
    try {
      const { data, error } = await supabase
        .from("save_files")
        .select(
          `
          *,
          brands (name, logo_url, primary_color, background_url),
          general_managers (name, image_url)
        `,
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error save_files:", error.message);
        return [];
      }
      return (data || []) as SaveFile[];
    } catch (err) {
      console.error("Catch save_files:", err);
      return [];
    }
  },

  async createSaveFile(params: {
    userId: string;
    name: string;
    brandId: number;
    gmId: number;
    enableFinances: boolean;
    initialBudget: number;
  }) {
    const { data, error } = await supabase
      .from("save_files")
      .insert([
        {
          user_id: params.userId,
          name: params.name,
          brand_id: params.brandId,
          gm_id: params.gmId,
          enable_finances: params.enableFinances,
          initial_budget: params.initialBudget,
          current_budget: params.initialBudget,
          current_week: 1,
          season: 1,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data as SaveFile;
  },

  // Obtener datos detallados para el Modal de Vista Previa de una partida
  async getSavePreviewData(saveId: string): Promise<SavePreviewData> {
    try {
      // 1. Obtener conteo de roster
      const { count: rosterCount, error: rosterError } = await supabase
        .from("save_roster")
        .select("*", { count: "exact", head: true })
        .eq("save_file_id", saveId);

      if (rosterError) console.error("Error contando roster:", rosterError);

      // 2. Obtener títulos con sus cinturones y campeones actuales
      const { data: titles, error: titlesError } = await supabase
        .from("save_titles")
        .select(
          `
          *,
          championships (*),
          save_roster:holder_id (
            id,
            wrestlers (*)
          )
        `,
        )
        .eq("save_file_id", saveId);

      if (titlesError) console.error("Error cargando títulos:", titlesError);

      return {
        rosterCount: rosterCount || 0,
        titles: (titles || []) as SaveTitleItem[],
      };
    } catch (err) {
      console.error("Catch getSavePreviewData:", err);
      return { rosterCount: 0, titles: [] };
    }
  },

  // Draft
  async getAllWrestlers() {
    const { data, error } = await supabase
      .from("wrestlers")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return (data || []) as Wrestler[];
  },

  async getSaveRoster(saveId: string) {
    const { data, error } = await supabase
      .from("save_roster")
      .select(
        `
        *,
        wrestlers (*)
      `,
      )
      .eq("save_file_id", saveId);

    if (error) throw error;
    return (data || []) as SaveRosterItem[];
  },

  async draftWrestlerToSave(saveId: string, wrestler: Wrestler) {
    const { data, error } = await supabase
      .from("save_roster")
      .insert([
        {
          save_file_id: saveId,
          wrestler_id: wrestler.id,
          ring_level: wrestler.ring_level || 10,
          mic: wrestler.mic || 3,
          crowd: wrestler.crowd || "face",
          status: "active",
          contract_weeks: 50,
          contract_weeks_left: 50,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async removeWrestlerFromSave(rosterItemId: string) {
    const { error } = await supabase
      .from("save_roster")
      .delete()
      .eq("id", rosterItemId);

    if (error) throw error;
  },

  // Championship
  async getAllChampionships() {
    const { data, error } = await supabase
      .from("championships")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return (data || []) as Championship[];
  },

  async addChampionshipToSave(params: {
    saveId: string;
    championship: Championship;
    championRosterId?: string | null;
  }) {
    const titleCategory =
      params.championship.category || params.championship.type || "World";

    const { data: saveTitle, error: titleError } = await supabase
      .from("save_titles")
      .insert([
        {
          save_file_id: params.saveId,
          championship_id: params.championship.id,
          name: params.championship.name,
          type: titleCategory,
          holder_id: params.championRosterId || null,
          current_defenses: 0,
          won_in_week: 1,
          status: params.championRosterId ? "active" : "vacant",
        },
      ])
      .select()
      .single();

    if (titleError) throw titleError;

    if (params.championRosterId && saveTitle) {
      const { error: reignError } = await supabase.from("title_reigns").insert([
        {
          save_title_id: saveTitle.id,
          champion_id: params.championRosterId,
          reign_number: 1,
          won_week: 1,
          successful_defenses: 0,
        },
      ]);

      if (reignError) throw reignError;
    }

    return saveTitle;
  },

  async deleteSaveFile(saveId: string) {
    const { data: titles } = await supabase
      .from("save_titles")
      .select("id")
      .eq("save_file_id", saveId);

    if (titles && titles.length > 0) {
      const titleIds = titles.map((t) => t.id);
      await supabase
        .from("title_reigns")
        .delete()
        .in("save_title_id", titleIds);
    }

    const { error } = await supabase
      .from("save_files")
      .delete()
      .eq("id", saveId);

    if (error) throw error;
  },
};
