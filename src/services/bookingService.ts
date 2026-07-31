import { supabase } from "../lib/supabase";

export type RivalryEffectType =
  | "NONE"
  | "START"
  | "INCREASE_1"
  | "INCREASE_2"
  | "END";

export interface PromoType {
  id: string;
  name: string;
  cost: number;
  is_vs: boolean;
  required_wrestlers: number;
}

export interface MatchFormat {
  id: string;
  name: string;
  team_sizes: number[];
}

export interface Stipulation {
  id: string;
  name: string;
  cost: number;
  allowed_formats: string[] | null;
}

export interface SegmentParticipant {
  id?: string;
  segment_id?: string;
  wrestler_id: string;
  team_number: number;
  role?: string;
  is_winner?: boolean;
  roster?: {
    id: string;
    wrestlers?: {
      id: number;
      name: string;
      image_url?: string;
    } | null;
  } | null;
}

export interface MatchDetails {
  segment_id?: string;
  match_format_id: string;
  stipulation_id: string;
  is_title_match: boolean;
  title_id?: string | null;
  finish_type?: string | null;
  winner_team_number?: number | null;
  rivalry_effect?: RivalryEffectType;
  has_interference?: boolean;
  stipulations?: {
    cost: number;
  } | null;
}

export interface PromoDetails {
  segment_id?: string;
  promo_type_id: string;
  rivalry_effect?: RivalryEffectType;
  promo_types?: {
    name: string;
    cost: number;
    is_vs?: boolean;
  } | null;
}

export interface BookingSegment {
  id: string;
  game_id: string;
  show_id?: string | null;
  week_number: number;
  segment_order: number;
  type: "MATCH" | "PROMO";
  rating?: number | null;
  rivalry_id?: string | null;
  notes?: string | null;
  created_at?: string;

  match_details?: MatchDetails | null;
  promo_details?: PromoDetails | null;
  participants?: SegmentParticipant[];
}

export interface CreateMatchSegmentParams {
  gameId: string;
  weekNumber: number;
  segmentOrder: number;
  rivalryId?: string | null;
  notes?: string;
  matchFormatId: string;
  stipulationId: string;
  isTitleMatch: boolean;
  titleId?: string | null;
  rivalryEffect?: RivalryEffectType;
  has_interference?: boolean;
  participants: {
    wrestlerId: string;
    teamNumber: number;
  }[];
}

export interface CreatePromoSegmentParams {
  gameId: string;
  weekNumber: number;
  segmentOrder: number;
  rivalryId?: string | null;
  notes?: string;
  promoTypeId: string;
  rivalryEffect?: RivalryEffectType;
  participants: {
    wrestlerId: string;
    teamNumber: number;
  }[];
}

export interface ManualIncomes {
  bonus: number;
  sponsorship: number;
  merch: number;
  network: number;
  other: number;
}

export const bookingService = {
  // 1. CARGAR CATÁLOGOS
  getBookingCatalogs: async () => {
    const [promosRes, formatsRes, stipulationsRes] = await Promise.all([
      supabase.from("promo_types").select("*").order("name"),
      supabase.from("match_formats").select("*"),
      supabase.from("stipulations").select("*").order("cost"),
    ]);

    if (promosRes.error) throw new Error(promosRes.error.message);
    if (formatsRes.error) throw new Error(formatsRes.error.message);
    if (stipulationsRes.error) throw new Error(stipulationsRes.error.message);

    const parsedMatchFormats = (formatsRes.data || []).map((f: any) => {
      let sizes = f.team_sizes;
      if (typeof sizes === "string") {
        sizes = sizes.replace(/[{}]/g, "").split(",").map(Number);
      }
      return {
        ...f,
        team_sizes: Array.isArray(sizes) ? sizes : [1, 1],
      } as MatchFormat;
    });

    return {
      promoTypes: (promosRes.data || []) as PromoType[],
      matchFormats: parsedMatchFormats,
      stipulations: (stipulationsRes.data || []) as Stipulation[],
    };
  },

  // 2. OBTENER CARTELERA DE LA SEMANA
  getWeekSegments: async (
    gameId: string,
    weekNumber: number,
  ): Promise<BookingSegment[]> => {
    const { data, error } = await supabase
      .from("booking_segments")
      .select(
        `
      *,
      match_details (
        *,
        stipulations (cost)
      ),
      promo_details (
        *,
        promo_types (name, cost)
      ),
      participants:segment_participants (
        id,
        wrestler_id,
        team_number,
        role,
        is_winner,
        roster:wrestler_id (
          id,
          wrestlers (id, name, image_url)
        )
      )
    `,
      )
      .eq("game_id", gameId)
      .eq("week_number", weekNumber)
      .order("segment_order", { ascending: true });

    if (error) {
      console.error("❌ Error en getWeekSegments:", error.message);
      throw new Error(error.message);
    }

    return data || [];
  },

  // 2B. OBTENER UN SEGMENTO POR ID
  getSegmentById: async (segmentId: string): Promise<BookingSegment | null> => {
    const { data, error } = await supabase
      .from("booking_segments")
      .select(
        `
      *,
      match_details (
        *,
        stipulations (cost)
      ),
      promo_details (
        *,
        promo_types (cost)
      ),
      participants:segment_participants (
        id,
        wrestler_id,
        team_number,
        role,
        is_winner,
        roster:wrestler_id (
          id,
          wrestlers (id, name, image_url)
        )
      )
    `,
      )
      .eq("id", segmentId)
      .single();

    if (error) {
      console.error("❌ Error en getSegmentById:", error.message);
      return null;
    }

    return data;
  },

  // 3. CREAR LUCHA
  createMatchSegment: async (params: CreateMatchSegmentParams) => {
    const { data: segment, error: segmentError } = await supabase
      .from("booking_segments")
      .insert({
        game_id: params.gameId,
        week_number: params.weekNumber,
        segment_order: params.segmentOrder,
        type: "MATCH",
        rivalry_id: params.rivalryId || null,
        notes: params.notes || null,
      })
      .select()
      .single();

    if (segmentError) throw new Error(segmentError.message);

    const { error: matchError } = await supabase.from("match_details").insert({
      segment_id: segment.id,
      match_format_id: params.matchFormatId,
      stipulation_id: params.stipulationId,
      is_title_match: params.isTitleMatch,
      title_id: params.titleId || null,
      rivalry_effect: params.rivalryEffect || "NONE",
      has_interference: params.has_interference || false,
    });

    if (matchError) throw new Error(matchError.message);

    const participantsData = params.participants.map((p) => ({
      segment_id: segment.id,
      wrestler_id: p.wrestlerId,
      team_number: p.teamNumber,
    }));

    const { error: partError } = await supabase
      .from("segment_participants")
      .insert(participantsData);

    if (partError) throw new Error(partError.message);

    return segment;
  },

  // 3B. ACTUALIZAR LUCHA EXISTENTE
  updateMatchSegment: async (
    segmentId: string,
    params: Omit<
      CreateMatchSegmentParams,
      "gameId" | "weekNumber" | "segmentOrder"
    >,
  ) => {
    const { error: segError } = await supabase
      .from("booking_segments")
      .update({
        type: "MATCH",
        rivalry_id: params.rivalryId || null,
        notes: params.notes || null,
      })
      .eq("id", segmentId);

    if (segError) throw new Error(segError.message);

    await supabase.from("promo_details").delete().eq("segment_id", segmentId);

    const { error: matchError } = await supabase.from("match_details").upsert({
      segment_id: segmentId,
      match_format_id: params.matchFormatId,
      stipulation_id: params.stipulationId,
      is_title_match: params.isTitleMatch,
      title_id: params.titleId || null,
      rivalry_effect: params.rivalryEffect || "NONE",
      has_interference: params.has_interference || false,
    });

    if (matchError) throw new Error(matchError.message);

    await supabase
      .from("segment_participants")
      .delete()
      .eq("segment_id", segmentId);

    const participantsData = params.participants.map((p) => ({
      segment_id: segmentId,
      wrestler_id: p.wrestlerId,
      team_number: p.teamNumber,
    }));

    const { error: partError } = await supabase
      .from("segment_participants")
      .insert(participantsData);

    if (partError) throw new Error(partError.message);
  },

  // 4. CREAR PROMO
  createPromoSegment: async (params: CreatePromoSegmentParams) => {
    const { data: segment, error: segmentError } = await supabase
      .from("booking_segments")
      .insert({
        game_id: params.gameId,
        week_number: params.weekNumber,
        segment_order: params.segmentOrder,
        type: "PROMO",
        rivalry_id: params.rivalryId || null,
        notes: params.notes || null,
      })
      .select()
      .single();

    if (segmentError) throw new Error(segmentError.message);

    const { error: promoError } = await supabase.from("promo_details").insert({
      segment_id: segment.id,
      promo_type_id: params.promoTypeId,
      rivalry_effect: params.rivalryEffect || "NONE",
    });

    if (promoError) throw new Error(promoError.message);

    const participantsData = params.participants.map((p) => ({
      segment_id: segment.id,
      wrestler_id: p.wrestlerId,
      team_number: p.teamNumber,
    }));

    const { error: partError } = await supabase
      .from("segment_participants")
      .insert(participantsData);

    if (partError) throw new Error(partError.message);

    return segment;
  },

  // 4B. ACTUALIZAR PROMO EXISTENTE
  updatePromoSegment: async (
    segmentId: string,
    params: Omit<
      CreatePromoSegmentParams,
      "gameId" | "weekNumber" | "segmentOrder"
    >,
  ) => {
    const { error: segError } = await supabase
      .from("booking_segments")
      .update({
        type: "PROMO",
        rivalry_id: params.rivalryId || null,
        notes: params.notes || null,
      })
      .eq("id", segmentId);

    if (segError) throw new Error(segError.message);

    await supabase.from("match_details").delete().eq("segment_id", segmentId);

    const { error: promoError } = await supabase.from("promo_details").upsert({
      segment_id: segmentId,
      promo_type_id: params.promoTypeId,
      rivalry_effect: params.rivalryEffect || "NONE",
    });

    if (promoError) throw new Error(promoError.message);

    await supabase
      .from("segment_participants")
      .delete()
      .eq("segment_id", segmentId);

    const participantsData = params.participants.map((p) => ({
      segment_id: segmentId,
      wrestler_id: p.wrestlerId,
      team_number: p.teamNumber,
    }));

    const { error: partError } = await supabase
      .from("segment_participants")
      .insert(participantsData);

    if (partError) throw new Error(partError.message);
  },

  // 5. REGISTRAR RESULTADOS DE SEGMENTOS
  saveMatchResult: async (params: {
    segmentId: string;
    rating: number;
    winnerTeamNumber?: number;
    finishType?: string;
    rivalryEffects?: { [rivalryKey: string]: RivalryEffectType };
    currentWeek?: number;
  }) => {
    const { error: segError } = await supabase
      .from("booking_segments")
      .update({ rating: params.rating })
      .eq("id", params.segmentId);

    if (segError) throw new Error(segError.message);

    const { data: participants } = await supabase
      .from("segment_participants")
      .select("wrestler_id, team_number, is_winner")
      .eq("segment_id", params.segmentId);

    if (params.winnerTeamNumber) {
      await supabase
        .from("match_details")
        .update({
          winner_team_number: params.winnerTeamNumber,
          finish_type: params.finishType || "Pinfall",
        })
        .eq("segment_id", params.segmentId);

      await supabase
        .from("segment_participants")
        .update({ is_winner: false })
        .eq("segment_id", params.segmentId);

      await supabase
        .from("segment_participants")
        .update({ is_winner: true })
        .eq("segment_id", params.segmentId)
        .eq("team_number", params.winnerTeamNumber);

      for (const p of participants || []) {
        const { data: rosterItem } = await supabase
          .from("save_roster")
          .select("id, wins, losses")
          .eq("id", p.wrestler_id)
          .single();

        if (rosterItem) {
          if (p.team_number === params.winnerTeamNumber) {
            await supabase
              .from("save_roster")
              .update({ wins: (rosterItem.wins || 0) + 1 })
              .eq("id", p.wrestler_id);
          } else {
            await supabase
              .from("save_roster")
              .update({ losses: (rosterItem.losses || 0) + 1 })
              .eq("id", p.wrestler_id);
          }
        }
      }

      // Lógica de Títulos
      const { data: matchData } = await supabase
        .from("match_details")
        .select("is_title_match, title_id")
        .eq("segment_id", params.segmentId)
        .single();

      if (matchData?.is_title_match && matchData?.title_id) {
        const titleId = matchData.title_id;
        const week = params.currentWeek || 1;

        const { data: titleInfo } = await supabase
          .from("save_titles")
          .select("id, holder_id, holder_2_id, current_defenses")
          .eq("id", titleId)
          .single();

        if (titleInfo) {
          const winningWrestlerIds = (participants || [])
            .filter((p) => p.team_number === params.winnerTeamNumber)
            .map((p) => p.wrestler_id);

          const winner1 = winningWrestlerIds[0] || null;
          const winner2 = winningWrestlerIds[1] || null;

          const isChampionRetaining =
            titleInfo.holder_id &&
            winningWrestlerIds.includes(titleInfo.holder_id);

          if (isChampionRetaining) {
            const newDefenses = (titleInfo.current_defenses || 0) + 1;
            await supabase
              .from("save_titles")
              .update({ current_defenses: newDefenses })
              .eq("id", titleId);

            await supabase
              .from("title_reigns")
              .update({ successful_defenses: newDefenses })
              .eq("save_title_id", titleId)
              .is("lost_week", null);
          } else if (winner1) {
            await supabase
              .from("title_reigns")
              .update({ lost_week: week })
              .eq("save_title_id", titleId)
              .is("lost_week", null);

            const { count: reignCount } = await supabase
              .from("title_reigns")
              .select("*", { count: "exact", head: true })
              .eq("save_title_id", titleId);

            const nextReignNumber = (reignCount || 0) + 1;

            await supabase.from("title_reigns").insert({
              save_title_id: titleId,
              champion_id: winner1,
              champion_2_id: winner2,
              reign_number: nextReignNumber,
              won_week: week,
              successful_defenses: 0,
            });

            await supabase
              .from("save_titles")
              .update({
                holder_id: winner1,
                holder_2_id: winner2,
                current_defenses: 0,
                won_in_week: week,
              })
              .eq("id", titleId);
          }
        }
      }
    }

    if (params.rivalryEffects) {
      for (const [rivalryKey, effect] of Object.entries(
        params.rivalryEffects,
      )) {
        if (effect === "NONE") continue;

        if (rivalryKey === "NEW" && effect === "START") {
          const { data: segmentData } = await supabase
            .from("booking_segments")
            .select("game_id")
            .eq("id", params.segmentId)
            .single();

          const team1 = participants?.filter((p) => p.team_number === 1) || [];
          const team2 = participants?.filter((p) => p.team_number === 2) || [];

          if (team1.length > 0 && team2.length > 0 && segmentData?.game_id) {
            const isTag = team1.length > 1 || team2.length > 1;

            const { data: newRiv, error: rivErr } = await supabase
              .from("rivalries")
              .insert({
                save_file_id: segmentData.game_id,
                type: isTag ? "tag" : "single",
                level: 1,
                is_active: true,
                created_at_week: params.currentWeek || 1,
                weeks_active: 0,
              })
              .select()
              .single();

            if (!rivErr && newRiv) {
              const participantsToInsert = [
                ...team1.map((p) => ({
                  rivalry_id: newRiv.id,
                  roster_id: p.wrestler_id,
                  side: "A",
                })),
                ...team2.map((p) => ({
                  rivalry_id: newRiv.id,
                  roster_id: p.wrestler_id,
                  side: "B",
                })),
              ];

              await supabase
                .from("rivalry_participants")
                .insert(participantsToInsert);

              await supabase
                .from("booking_segments")
                .update({ rivalry_id: newRiv.id })
                .eq("id", params.segmentId);
            }
          }
        } else {
          const { data: existingRivalry } = await supabase
            .from("rivalries")
            .select("id, level, is_active")
            .eq("id", rivalryKey)
            .single();

          if (existingRivalry) {
            if (effect === "INCREASE_1") {
              const nextLevel = Math.min(4, (existingRivalry.level || 1) + 1);
              await supabase
                .from("rivalries")
                .update({ level: nextLevel })
                .eq("id", existingRivalry.id);
            } else if (effect === "INCREASE_2") {
              const nextLevel = Math.min(4, (existingRivalry.level || 1) + 2);
              await supabase
                .from("rivalries")
                .update({ level: nextLevel })
                .eq("id", existingRivalry.id);
            } else if (effect === "END") {
              await supabase
                .from("rivalries")
                .update({
                  is_active: false,
                  ends_at_week: params.currentWeek || 1,
                })
                .eq("id", existingRivalry.id);
            }
          }
        }
      }
    }
  },

  // 6. PROCESAR FINANZAS SIMPLIFICADAS CON INGRESOS MANUALES
  processShowFinances: async (
    gameId: string,
    weekNumber: number,
    manualIncomes: ManualIncomes,
  ) => {
    const { data: saveFile, error: saveErr } = await supabase
      .from("save_files")
      .select("enable_finances, current_budget")
      .eq("id", gameId)
      .single();

    if (saveErr || !saveFile) {
      console.log("❌ Error al buscar el save_file:", saveErr?.message);
      return;
    }

    if (!saveFile.enable_finances) {
      console.log("⚠️ Las finanzas están desactivadas en esta partida.");
      return;
    }

    console.log("✅ Finanzas activas, procesando semana...", weekNumber);

    const segments = await bookingService.getWeekSegments(gameId, weekNumber);
    let totalBookingCost = 0;

    segments.forEach((seg) => {
      if (seg.type === "MATCH") {
        const stipCost = Number(seg.match_details?.stipulations?.cost || 0);
        const interferenceCost = seg.match_details?.has_interference ? 2000 : 0;
        totalBookingCost += stipCost + interferenceCost;
      } else if (seg.type === "PROMO") {
        totalBookingCost += Number(seg.promo_details?.promo_types?.cost || 0);
      }
    });

    const incomeBonus = Number(manualIncomes.bonus || 0);
    const incomeSponsorship = Number(manualIncomes.sponsorship || 0);
    const incomeMerch = Number(manualIncomes.merch || 0);
    const incomeNetwork = Number(manualIncomes.network || 0);
    const incomeOther = Number(manualIncomes.other || 0);

    const totalIncome =
      incomeBonus +
      incomeSponsorship +
      incomeMerch +
      incomeNetwork +
      incomeOther;

    const totalExpenses = totalBookingCost;
    const netProfit = totalIncome - totalExpenses;

    // Verificar si ya existe registro en weekly_finances para esta semana
    const { data: existingFin } = await supabase
      .from("weekly_finances")
      .select("id")
      .eq("save_file_id", gameId)
      .eq("week_number", weekNumber)
      .single();

    if (existingFin) {
      const { error: updateErr } = await supabase
        .from("weekly_finances")
        .update({
          income_bonus: incomeBonus,
          income_sponsorship: incomeSponsorship,
          income_merch: incomeMerch,
          income_network: incomeNetwork,
          income_other: incomeOther,
          expense_booking: totalBookingCost,
        })
        .eq("id", existingFin.id);

      if (updateErr)
        console.log(
          "❌ Error al actualizar weekly_finances:",
          updateErr.message,
        );
    } else {
      const { error: insertErr } = await supabase
        .from("weekly_finances")
        .insert({
          save_file_id: gameId,
          week_number: weekNumber,
          income_bonus: incomeBonus,
          income_sponsorship: incomeSponsorship,
          income_merch: incomeMerch,
          income_network: incomeNetwork,
          income_other: incomeOther,
          expense_booking: totalBookingCost,
        });

      if (insertErr)
        console.log(
          "❌ Error al insertar en weekly_finances:",
          insertErr.message,
        );
    }

    // Actualizar presupuesto actual en save_files
    const newBudget = Number(saveFile.current_budget || 0) + netProfit;
    const { error: budgetErr } = await supabase
      .from("save_files")
      .update({ current_budget: newBudget })
      .eq("id", gameId);

    if (budgetErr)
      console.log("❌ Error al actualizar current_budget:", budgetErr.message);
  },

  // 7. ELIMINAR SEGMENTO
  deleteSegment: async (segmentId: string) => {
    const { error } = await supabase
      .from("booking_segments")
      .delete()
      .eq("id", segmentId);

    if (error) throw new Error(error.message);
  },

  // 8. ORDENAR SEGMENTOS
  updateSegmentOrder: async (segmentId: string, newOrder: number) => {
    const { error } = await supabase
      .from("booking_segments")
      .update({ segment_order: newOrder })
      .eq("id", segmentId);

    if (error) throw new Error(error.message);
  },
};
