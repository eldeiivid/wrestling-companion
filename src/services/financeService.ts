import { supabase } from "../lib/supabase";

export const financeService = {
  // 1. Obtener presupuesto actual y todo el historial financiero
  getFinancesData: async (saveId: string) => {
    const [saveFileRes, historyRes] = await Promise.all([
      supabase
        .from("save_files")
        .select("current_budget")
        .eq("id", saveId)
        .single(),
      supabase
        .from("weekly_finances")
        .select("*")
        .eq("save_file_id", saveId)
        .order("week_number", { ascending: false }),
    ]);

    if (saveFileRes.error) throw new Error(saveFileRes.error.message);
    if (historyRes.error) throw new Error(historyRes.error.message);

    return {
      currentBudget: Number(saveFileRes.data?.current_budget || 0),
      records: historyRes.data || [],
    };
  },

  // 2. Registrar o actualizar un movimiento extra (ingreso o gasto manual) en la semana seleccionada
  addExtraTransaction: async (params: {
    saveId: string;
    weekNumber: number;
    type: "INCOME" | "EXPENSE";
    amount: number;
    currentBudget: number;
    existingRecord: any;
  }) => {
    const { saveId, weekNumber, type, amount, currentBudget, existingRecord } =
      params;

    let recordId = existingRecord?.id;

    if (!recordId) {
      // Si la semana no tiene registro financiero previo, lo creamos limpio
      const { data: newRec, error: insErr } = await supabase
        .from("weekly_finances")
        .insert({
          save_file_id: saveId,
          week_number: weekNumber,
          income_extra: type === "INCOME" ? amount : 0,
          expense_extra: type === "EXPENSE" ? amount : 0,
        })
        .select()
        .single();

      if (insErr) throw new Error(insErr.message);
      recordId = newRec.id;
    } else {
      // Si ya existe, actualizamos sumando el monto extra al acumulado anterior
      const prevExtra =
        type === "INCOME"
          ? Number(existingRecord.income_extra || 0)
          : Number(existingRecord.expense_extra || 0);

      const updatedVal = prevExtra + amount;
      const updatePayload =
        type === "INCOME"
          ? { income_extra: updatedVal }
          : { expense_extra: updatedVal };

      const { error: updErr } = await supabase
        .from("weekly_finances")
        .update(updatePayload)
        .eq("id", recordId);

      if (updErr) throw new Error(updErr.message);
    }

    // Actualizar presupuesto general en save_files (+ si es ingreso, - si es gasto)
    const budgetChange = type === "INCOME" ? amount : -amount;
    const newBudget = currentBudget + budgetChange;

    const { error: budgetErr } = await supabase
      .from("save_files")
      .update({ current_budget: newBudget })
      .eq("id", saveId);

    if (budgetErr) throw new Error(budgetErr.message);

    return newBudget;
  },
};
