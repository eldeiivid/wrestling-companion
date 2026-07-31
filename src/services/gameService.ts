import { supabase } from "../lib/supabase";

export type Brand = {
  id: number;
  name: string;
  logo_url: string;
  primary_color: string;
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

// End Draft

// Championship
export type Championship = {
  id: number;
  name: string;
  category: string;
  gender: string;
  is_mitb: boolean;
  image_url: string;
};
// End Championship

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
    console.log("🔍 Iniciando busqueda de partidas para el usuario:", userId);
    try {
      const { data, error } = await supabase
        .from("save_files")
        .select(
          `
          *,
          brands (name, logo_url, primary_color),
          general_managers (name, image_url)
        `,
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("❌ Error en query Supabase save_files:", error.message);
        return [];
      }

      console.log("✅ Partidas obtenidas con éxito:", data?.length || 0);
      return (data || []) as SaveFile[];
    } catch (err) {
      console.error("💥 Catch fatal obteniendo partidas:", err);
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

  //Draft
  // Obtener todos los luchadores disponibles en el catálogo general
  async getAllWrestlers() {
    const { data, error } = await supabase
      .from("wrestlers")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return data as Wrestler[];
  },

  // Obtener el Roster actual drafteado en una partida específica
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
    return data as SaveRosterItem[];
  },

  // Draftear / Agregar un luchador a la partida con contrato de 50 semanas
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

  // Remover un luchador del roster (en caso de arrepentirse durante el draft)
  async removeWrestlerFromSave(rosterItemId: string) {
    const { error } = await supabase
      .from("save_roster")
      .delete()
      .eq("id", rosterItemId);

    if (error) throw error;
  },

  //Championship
  // 1. Obtener catálogo global de títulos
  async getAllChampionships() {
    const { data, error } = await supabase
      .from("championships")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    return data as Championship[];
  },

  // 2. Activar un título en la partida y asignar campeón inicial (opcional)
  async addChampionshipToSave(params: {
    saveId: string;
    championship: Championship;
    championRosterId?: string | null;
  }) {
    // A. Crear título activo en la partida
    const { data: saveTitle, error: titleError } = await supabase
      .from("save_titles")
      .insert([
        {
          save_file_id: params.saveId,
          championship_id: params.championship.id, // 👈 ¡ESTE ERA EL CAMPO CLAVE QUE FALTABA!
          name: params.championship.name,
          type: params.championship.category,
          holder_id: params.championRosterId || null,
          current_defenses: 0,
          won_in_week: 1,
          status: params.championRosterId ? "active" : "vacant",
        },
      ])
      .select()
      .single();

    if (titleError) throw titleError;

    // B. Si asignó un campeón inicial, registrar el Reinado #1 en el historial
    if (params.championRosterId) {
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

  // Eliminar una partida guardada (gracias a ON DELETE CASCADE en Supabase, eliminará también su roster, títulos y rivalidades)
  async deleteSaveFile(saveId: string) {
    // 1. Obtener títulos de la partida
    const { data: titles } = await supabase
      .from("save_titles")
      .select("id")
      .eq("save_file_id", saveId);

    if (titles && titles.length > 0) {
      const titleIds = titles.map((t) => t.id);
      // 2. Borrar reinados asociados
      await supabase
        .from("title_reigns")
        .delete()
        .in("save_title_id", titleIds);
    }

    // 3. Borrar la partida (el resto se eliminará si tiene cascade)
    const { error } = await supabase
      .from("save_files")
      .delete()
      .eq("id", saveId);

    if (error) throw error;
  },
};
