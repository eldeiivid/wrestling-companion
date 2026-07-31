import { supabase } from "../lib/supabase";

export interface RivalryParticipant {
  id: string;
  side: "A" | "B";
  roster_id: string;
  save_roster?: {
    id: string;
    ring_level: number;
    mic: number;
    crowd: string;
    wrestlers?: {
      id: number;
      name: string;
      image_url?: string;
    };
  };
}

export interface Rivalry {
  id: string;
  save_file_id: string;
  type: "single" | "tag";
  level: number;
  is_active: boolean;
  created_at_week: number;
  weeks_active: number;
  ends_at_week?: number;
  participants?: RivalryParticipant[];
}

export interface CreateRivalryParams {
  saveFileId: string;
  type: "single" | "tag";
  level?: number;
  createdWeek: number;
  sideA: string[];
  sideB: string[];
}

export const rivalryService = {
  // OBTENER RIVALIDADES
  getRivalries: async (saveFileId: string): Promise<Rivalry[]> => {
    const { data, error } = await supabase
      .from("rivalries")
      .select(
        `
        *,
        participants:rivalry_participants (
          id,
          side,
          roster_id,
          save_roster (
            id,
            ring_level,
            mic,
            crowd,
            wrestlers (id, name, image_url)
          )
        )
      `,
      )
      .eq("save_file_id", saveFileId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  },

  // CREAR RIVALIDAD
  createRivalry: async (params: CreateRivalryParams) => {
    const { saveFileId, type, level = 1, createdWeek, sideA, sideB } = params;
    const expectedCount = type === "single" ? 1 : 2;

    if (sideA.length !== expectedCount || sideB.length !== expectedCount) {
      throw new Error(`Se requieren ${expectedCount} luchador(es) por bando.`);
    }

    const { data: rivalry, error: rivalryError } = await supabase
      .from("rivalries")
      .insert({
        save_file_id: saveFileId,
        type,
        level,
        is_active: true,
        created_at_week: createdWeek,
        weeks_active: 0,
      })
      .select()
      .single();

    if (rivalryError) throw new Error(rivalryError.message);

    const participantsData = [
      ...sideA.map((rosterId) => ({
        rivalry_id: rivalry.id,
        roster_id: rosterId,
        side: "A" as const,
      })),
      ...sideB.map((rosterId) => ({
        rivalry_id: rivalry.id,
        roster_id: rosterId,
        side: "B" as const,
      })),
    ];

    const { error: partError } = await supabase
      .from("rivalry_participants")
      .insert(participantsData);

    if (partError) {
      await supabase.from("rivalries").delete().eq("id", rivalry.id);
      throw new Error(partError.message);
    }

    return rivalry;
  },

  // CAMBIAR NIVEL DE RIVALIDAD (1 a 4)
  updateLevel: async (rivalryId: string, newLevel: number) => {
    const validLevel = Math.min(4, Math.max(1, newLevel));
    const { error } = await supabase
      .from("rivalries")
      .update({ level: validLevel })
      .eq("id", rivalryId);

    if (error) throw new Error(error.message);
    return true;
  },

  // FINALIZAR RIVALIDAD
  endRivalry: async (rivalryId: string) => {
    const { error } = await supabase
      .from("rivalries")
      .update({ is_active: false })
      .eq("id", rivalryId);

    if (error) throw new Error(error.message);
    return true;
  },

  // Agregar a src/services/rivalryService.ts

  getRivalryById: async (rivalryId: string): Promise<Rivalry> => {
    const { data, error } = await supabase
      .from("rivalries")
      .select(
        `
      *,
      participants:rivalry_participants (
        id,
        side,
        roster_id,
        save_roster (
          id,
          ring_level,
          mic,
          crowd,
          wrestlers (id, name, image_url)
        )
      )
    `,
      )
      .eq("id", rivalryId)
      .single();

    if (error) {
      console.error("❌ Error en getRivalryById:", error);
      throw new Error(error.message);
    }

    return data;
  },
};
