import { supabase } from "../lib/supabase";

export interface UpdateAttributesParams {
  rosterId: string;
  wrestlerBaseId?: string;
  wins: number;
  losses: number;
  mainClass: string;
  secondaryClass: string;
  crowd: "face" | "heel";
  ringLevel: number;
  mic: number;
}

export const wrestlerService = {
  // 1. OBTENER DETALLE DEL WRESTLER
  getWrestlerDetail: async (rosterId: string) => {
    const { data, error } = await supabase
      .from("save_roster")
      .select(
        `
        *,
        wrestlers (id, name, main_class, image_url)
      `,
      )
      .eq("id", rosterId)
      .single();

    if (error) {
      console.error("❌ Error en getWrestlerDetail:", error);
      throw new Error(error.message);
    }
    return data;
  },

  // 2. ACTUALIZAR CONTRATO
  updateContract: async (
    rosterId: string,
    currentWeeks: number,
    extraWeeks: number,
  ) => {
    const totalWeeks = currentWeeks + extraWeeks;

    const { data, error } = await supabase
      .from("save_roster")
      .update({
        contract_weeks_left: totalWeeks,
      })
      .eq("id", rosterId)
      .select();

    if (error) {
      console.error("❌ Error en updateContract:", error);
      throw new Error(error.message);
    }

    if (!data || data.length === 0) {
      throw new Error(
        "No se actualizó ninguna fila. Revisa los permisos RLS en save_roster.",
      );
    }

    return data[0];
  },

  // En src/services/wrestlerService.ts
  updateAttributes: async (params: UpdateAttributesParams) => {
    const { data, error } = await supabase
      .from("save_roster")
      .update({
        wins: params.wins,
        losses: params.losses,
        main_class: params.mainClass, // 👈 Ahora se guarda solo en esta partida
        secondary_class: params.secondaryClass,
        crowd: params.crowd,
        ring_level: params.ringLevel,
        mic: params.mic,
      })
      .eq("id", params.rosterId)
      .select();

    if (error) throw new Error(error.message);
    return data[0];
  },

  // 4. LIBERAR LUCHADOR
  releaseWrestler: async (rosterId: string) => {
    const { error } = await supabase
      .from("save_roster")
      .delete()
      .eq("id", rosterId);

    if (error) {
      console.error("❌ Error al liberar luchador:", error);
      throw new Error(error.message);
    }

    return true;
  },
};
