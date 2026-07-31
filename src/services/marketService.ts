import { supabase } from "../lib/supabase";

export interface FreeAgent {
  id: number;
  name: string;
  gender: string;
  status: string;
  ring_level: number;
  mic: number;
  crowd: "face" | "heel";
  main_class: string;
  image_url?: string;
}

export interface SaveInfo {
  id: string;
  enable_finances: boolean;
  current_budget: number;
}

export interface SignWrestlerParams {
  saveId: string;
  wrestler: FreeAgent;
  contractWeeks: number;
  signingCost?: number;
  enableFinances: boolean;
  currentBudget: number;
}

export const marketService = {
  // 1. OBTENER INFORMACIÓN DE LA PARTIDA (FINANZAS Y PRESUPUESTO)
  getSaveInfo: async (saveId: string): Promise<SaveInfo> => {
    const { data, error } = await supabase
      .from("save_files")
      .select("id, enable_finances, current_budget")
      .eq("id", saveId)
      .single();

    if (error) {
      console.error("❌ Error al obtener info de la partida:", error);
      throw new Error(error.message);
    }

    return data;
  },

  // 2. OBTENER AGENTES LIBRES (Wrestlers no contratados en esta partida)
  getFreeAgents: async (saveId: string): Promise<FreeAgent[]> => {
    // A) Obtener IDs de luchadores contratados en esta partida
    const { data: rosterData, error: rosterError } = await supabase
      .from("save_roster")
      .select("wrestler_id")
      .eq("save_file_id", saveId);

    if (rosterError) {
      console.error("❌ Error al consultar save_roster:", rosterError);
      throw new Error(rosterError.message);
    }

    const hiredWrestlerIds = rosterData.map((item) => item.wrestler_id);

    // B) Consultar tabla de wrestlers excluyendo los IDs ya contratados
    let query = supabase.from("wrestlers").select("*");

    if (hiredWrestlerIds.length > 0) {
      query = query.not("id", "in", `(${hiredWrestlerIds.join(",")})`);
    }

    const { data: wrestlersData, error: wrestlersError } = await query;

    if (wrestlersError) {
      console.error("❌ Error al consultar agentes libres:", wrestlersError);
      throw new Error(wrestlersError.message);
    }

    return wrestlersData || [];
  },

  // 3. FICHAJE / CONTRATACIÓN DE WRESTLER
  signWrestler: async (params: SignWrestlerParams) => {
    const {
      saveId,
      wrestler,
      contractWeeks,
      signingCost = 0,
      enableFinances,
      currentBudget,
    } = params;

    // A) Validaciones previas
    if (contractWeeks <= 0) {
      throw new Error("Ingresa una cantidad válida de semanas.");
    }

    if (enableFinances) {
      if (signingCost < 0) {
        throw new Error("El costo de fichaje no puede ser negativo.");
      }
      if (signingCost > currentBudget) {
        throw new Error("No tienes presupuesto suficiente para este fichaje.");
      }
    }

    // B) Insertar el luchador en save_roster
    const { data: rosterData, error: rosterError } = await supabase
      .from("save_roster")
      .insert({
        save_file_id: saveId,
        wrestler_id: wrestler.id,
        contract_weeks: contractWeeks,
        contract_weeks_left: contractWeeks,
        ring_level: wrestler.ring_level || 50,
        mic: wrestler.mic || 3,
        crowd: wrestler.crowd || "face",
        main_class: wrestler.main_class || "Fighter",
        status: "active",
        wins: 0,
        losses: 0,
      })
      .select();

    if (rosterError) {
      console.error("❌ Error al insertar en save_roster:", rosterError);
      throw new Error(rosterError.message);
    }

    // C) Si finanzas están activas y hay un costo de fichaje mayor a 0
    if (enableFinances && signingCost > 0) {
      const newBudget = currentBudget - signingCost;

      // 1. Actualizar el presupuesto actual en save_files
      const { error: budgetError } = await supabase
        .from("save_files")
        .update({ current_budget: newBudget })
        .eq("id", saveId);

      if (budgetError) {
        console.error("❌ Error al actualizar presupuesto:", budgetError);
        throw new Error(
          "El luchador fue contratado, pero hubo un error actualizando el presupuesto.",
        );
      }

      // 2. Obtener la semana actual de la partida
      const { data: saveFile, error: saveFileError } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", saveId)
        .single();

      if (saveFileError) {
        console.error("❌ Error al obtener la semana actual:", saveFileError);
        throw new Error("Error al sincronizar las finanzas de la semana.");
      }

      const currentWeek = saveFile?.current_week || 1;

      // 3. Buscar si ya existe un registro financiero para la semana actual
      const { data: existingFin } = await supabase
        .from("weekly_finances")
        .select("id, expense_signing")
        .eq("save_file_id", saveId)
        .eq("week_number", currentWeek)
        .single();

      if (existingFin) {
        // Si ya existe, sumamos el costo al Signing Bonus existente de esa semana
        const prevSigning = Number(existingFin.expense_signing || 0);
        const { error: updateFinErr } = await supabase
          .from("weekly_finances")
          .update({ expense_signing: prevSigning + signingCost })
          .eq("id", existingFin.id);

        if (updateFinErr) {
          console.error(
            "❌ Error al actualizar weekly_finances:",
            updateFinErr,
          );
        }
      } else {
        // Si no existe un registro para esta semana, creamos uno nuevo con el gasto de fichaje
        const { error: insertFinErr } = await supabase
          .from("weekly_finances")
          .insert({
            save_file_id: saveId,
            week_number: currentWeek,
            expense_signing: signingCost,
          });

        if (insertFinErr) {
          console.error(
            "❌ Error al insertar en weekly_finances:",
            insertFinErr,
          );
        }
      }
    }

    return rosterData[0];
  },
};
