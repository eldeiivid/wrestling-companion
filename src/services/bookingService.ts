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
  image_url?: string | null;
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
  is_main_event?: boolean;
  stipulations?: Stipulation | null; // 👈 Actualizado para recibir toda la info de la estipulación incluyendo la image_url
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

  // 2. OBTENER CARTELERA DE LA SEMANA (🛠️ CORREGIDO: Trae todo de stipulations (*))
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
        stipulations (*)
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

  // 2B. OBTENER UN SEGMENTO POR ID (🛠️ CORREGIDO: Trae todo de stipulations (*))
  getSegmentById: async (segmentId: string): Promise<BookingSegment | null> => {
    const { data, error } = await supabase
      .from("booking_segments")
      .select(
        `
      *,
      match_details (
        *,
        stipulations (*)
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
    let verifiedRivalryId = params.rivalryId || null;

    if (verifiedRivalryId) {
      const { data: participantsOfRivalry } = await supabase
        .from("rivalry_participants")
        .select("roster_id")
        .eq("rivalry_id", verifiedRivalryId);

      const officialRosterIds = (participantsOfRivalry || []).map(
        (p: any) => p.roster_id,
      );
      const incomingRosterIds = params.participants.map((p) => p.wrestlerId);

      const belongsToFeud = incomingRosterIds.some((id) =>
        officialRosterIds.includes(id),
      );
      if (!belongsToFeud) {
        verifiedRivalryId = null;
      }
    }

    const { data: segment, error: segmentError } = await supabase
      .from("booking_segments")
      .insert({
        game_id: params.gameId,
        week_number: params.weekNumber,
        segment_order: params.segmentOrder,
        type: "MATCH",
        rivalry_id: verifiedRivalryId,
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
      is_main_event: false,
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
    let verifiedRivalryId = params.rivalryId || null;

    if (verifiedRivalryId) {
      const { data: participantsOfRivalry } = await supabase
        .from("rivalry_participants")
        .select("roster_id")
        .eq("rivalry_id", verifiedRivalryId);

      const officialRosterIds = (participantsOfRivalry || []).map(
        (p: any) => p.roster_id,
      );
      const incomingRosterIds = params.participants.map((p) => p.wrestlerId);

      const belongsToFeud = incomingRosterIds.some((id) =>
        officialRosterIds.includes(id),
      );
      if (!belongsToFeud) {
        verifiedRivalryId = null;
      }
    }

    const { error: segError } = await supabase
      .from("booking_segments")
      .update({
        type: "MATCH",
        rivalry_id: verifiedRivalryId,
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

  // 5. REGISTRAR RESULTADOS DE SEGMENTOS, TÍTULOS Y NOTICIAS AUTOMÁTICAS
  saveMatchResult: async (params: {
    segmentId: string;
    rating: number;
    winnerTeamNumber?: number;
    finishType?: string;
    rivalryEffects?: { [rivalryKey: string]: RivalryEffectType };
    currentWeek?: number;
  }) => {
    const week = params.currentWeek || 1;

    const { error: segError } = await supabase
      .from("booking_segments")
      .update({ rating: params.rating })
      .eq("id", params.segmentId);

    if (segError) throw new Error(segError.message);

    const { data: currentSegment } = await supabase
      .from("booking_segments")
      .select("game_id, week_number, type")
      .eq("id", params.segmentId)
      .single();

    const gameId = currentSegment?.game_id;

    if (currentSegment && currentSegment.type === "MATCH") {
      const { data: allMatches } = await supabase
        .from("booking_segments")
        .select("id, segment_order")
        .eq("game_id", gameId)
        .eq("week_number", currentSegment.week_number)
        .eq("type", "MATCH")
        .order("segment_order", { ascending: false });

      if (allMatches && allMatches.length > 0) {
        const topMatchId = allMatches[0].id;
        for (const m of allMatches) {
          await supabase
            .from("match_details")
            .update({ is_main_event: m.id === topMatchId })
            .eq("segment_id", m.id);
        }
      }
    }

    const { data: participants } = await supabase
      .from("segment_participants")
      .select(
        `
        wrestler_id,
        team_number,
        is_winner,
        save_roster:wrestler_id (
          id,
          wrestlers (
            name
          )
        )
      `,
      )
      .eq("segment_id", params.segmentId);

    if (params.winnerTeamNumber && gameId) {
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

        const rosterAny: any = p.save_roster;
        const wrestlerName = rosterAny?.wrestlers?.name || "Luchador";

        if (rosterItem) {
          if (p.team_number === params.winnerTeamNumber) {
            const newWins = (rosterItem.wins || 0) + 1;
            await supabase
              .from("save_roster")
              .update({ wins: newWins })
              .eq("id", p.wrestler_id);

            if (newWins > 0 && newWins % 5 === 0) {
              await supabase.from("save_news").insert({
                save_file_id: gameId,
                week_number: week,
                type: "WIN_STREAK",
                metadata: {
                  message: `¡${wrestlerName} encadena una impresionante racha de ${newWins} victorias consecutivas!`,
                },
              });
            }
          } else {
            const newLosses = (rosterItem.losses || 0) + 1;
            await supabase
              .from("save_roster")
              .update({ losses: newLosses })
              .eq("id", p.wrestler_id);

            if (newLosses > 0 && newLosses % 5 === 0) {
              await supabase.from("save_news").insert({
                save_file_id: gameId,
                week_number: week,
                type: "LOSE_STREAK",
                metadata: {
                  message: `Momento difícil: ${wrestlerName} acumula una racha negativa de ${newLosses} derrotas.`,
                },
              });
            }
          }
        }
      }

      if (params.rating >= 4.5) {
        await supabase.from("save_news").insert({
          save_file_id: gameId,
          week_number: week,
          type: "MATCH_OF_THE_NIGHT",
          metadata: {
            rating: params.rating,
            message: `¡Combate memorable calificado con ${params.rating} ⭐estrellas!`,
          },
        });
      }

      const { data: matchData } = await supabase
        .from("match_details")
        .select("is_title_match, title_id")
        .eq("segment_id", params.segmentId)
        .single();

      if (matchData?.is_title_match && matchData?.title_id) {
        const titleId = matchData.title_id;

        const { data: titleInfo } = await supabase
          .from("save_titles")
          .select("id, name, holder_id, holder_2_id, current_defenses")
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

            let championName = "El campeón";
            if (titleInfo.holder_id) {
              const { data: champData } = await supabase
                .from("save_roster")
                .select("wrestlers (name)")
                .eq("id", titleInfo.holder_id)
                .single();
              if (champData?.wrestlers) {
                const champAny: any = champData.wrestlers;
                championName = champAny?.name || "El campeón";
              }
            }

            await supabase.from("save_news").insert({
              save_file_id: gameId,
              week_number: week,
              type: "SUCCESSFUL_DEFENSE",
              metadata: {
                title: titleInfo.name,
                champion: championName,
                defenses: newDefenses,
                message: `¡Imparable! ${championName} retuvo con éxito el campeonato ${titleInfo.name} (Defensa #${newDefenses}).`,
              },
            });
          } else if (winner1) {
            const winnerParticipant = participants?.find(
              (p) => p.wrestler_id === winner1,
            );
            const winnerRosterAny: any = winnerParticipant?.save_roster;
            const winnerName = winnerRosterAny?.wrestlers?.name || "El retador";

            let loserName = "el anterior monarca";
            if (titleInfo.holder_id) {
              const { data: oldHolderData } = await supabase
                .from("save_roster")
                .select("wrestlers (name)")
                .eq("id", titleInfo.holder_id)
                .single();
              if (oldHolderData?.wrestlers) {
                const oldWrestlerAny: any = oldHolderData.wrestlers;
                loserName = oldWrestlerAny?.name || "el anterior monarca";
              }
            }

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

            await supabase.from("save_news").insert({
              save_file_id: gameId,
              week_number: week,
              type: "TITLE_CHANGE",
              metadata: {
                title: titleInfo.name,
                winner: winnerName,
                loser: loserName,
                message: `¡Nuevo Campeón! ${winnerName} derrotó a ${loserName} para coronarse monarca de ${titleInfo.name}.`,
              },
            });
          }
        }
      }
    }

    if (params.rivalryEffects && gameId) {
      for (const [rivalryKey, effect] of Object.entries(
        params.rivalryEffects,
      )) {
        if (effect === "NONE") continue;

        if (rivalryKey === "NEW" && effect === "START") {
          const team1 = participants?.filter((p) => p.team_number === 1) || [];
          const team2 = participants?.filter((p) => p.team_number === 2) || [];

          if (team1.length > 0 && team2.length > 0) {
            const isTag = team1.length > 1 || team2.length > 1;

            const { data: newRiv, error: rivErr } = await supabase
              .from("rivalries")
              .insert({
                save_file_id: gameId,
                type: isTag ? "tag" : "single",
                level: 1,
                is_active: true,
                created_at_week: week,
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
            .select("id, level, is_active, created_at_week")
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
                  ends_at_week: week,
                })
                .eq("id", existingRivalry.id);
            }
          }
        }
      }
    }
  },

  // 6. PROCESAR FINANZAS Y NOTICIAS FINANCIERAS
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

    const { data: existingFin } = await supabase
      .from("weekly_finances")
      .select("id")
      .eq("save_file_id", gameId)
      .eq("week_number", weekNumber)
      .single();

    if (existingFin) {
      await supabase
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
    } else {
      await supabase.from("weekly_finances").insert({
        save_file_id: gameId,
        week_number: weekNumber,
        income_bonus: incomeBonus,
        income_sponsorship: incomeSponsorship,
        income_merch: incomeMerch,
        income_network: incomeNetwork,
        income_other: incomeOther,
        expense_booking: totalBookingCost,
      });
    }

    const newBudget = Number(saveFile.current_budget || 0) + netProfit;
    await supabase
      .from("save_files")
      .update({ current_budget: newBudget })
      .eq("id", gameId);

    if (Math.abs(netProfit) >= 10000) {
      const isProfit = netProfit > 0;
      await supabase.from("save_news").insert({
        save_file_id: gameId,
        week_number: weekNumber,
        type: isProfit ? "FINANCIAL_SUCCESS" : "FINANCIAL_LOSS",
        metadata: {
          amount: netProfit,
          message: isProfit
            ? `¡Excelente gestión financiera! El show generó un beneficio neto de $${netProfit.toLocaleString()}.`
            : `Alerta económica: El show registró un déficit financiero de $${Math.abs(netProfit).toLocaleString()}.`,
        },
      });
    }

    const validRatings = segments
      .map((s) => Number(s.rating))
      .filter((r) => !isNaN(r) && r > 0);

    if (validRatings.length > 0) {
      const avgShowRating =
        validRatings.reduce((acc, curr) => acc + curr, 0) / validRatings.length;
      if (avgShowRating >= 4.5) {
        await supabase.from("save_news").insert({
          save_file_id: gameId,
          week_number: weekNumber,
          type: "SUCCESSFUL_SHOW",
          metadata: {
            rating: avgShowRating.toFixed(1),
            message: `¡Calificación histórica del show! El evento semanal obtuvo un promedio fenomenal de ${avgShowRating.toFixed(1)} ⭐ estrellas.`,
          },
        });
      }
    }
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

  // 9. AVANZAR DE SEMANA Y ACTUALIZAR FEUDOS ACTIVOS
  advanceWeek: async (gameId: string) => {
    const { data: saveFile, error: saveErr } = await supabase
      .from("save_files")
      .select("current_week")
      .eq("id", gameId)
      .single();

    if (saveErr || !saveFile) {
      throw new Error("No se pudo obtener la información de la partida.");
    }

    const nextWeek = saveFile.current_week + 1;

    const { error: updateSaveErr } = await supabase
      .from("save_files")
      .update({ current_week: nextWeek })
      .eq("id", gameId);

    if (updateSaveErr) throw new Error(updateSaveErr.message);

    const { data: activeRivalries, error: rivFetchErr } = await supabase
      .from("rivalries")
      .select("id, weeks_active")
      .eq("save_file_id", gameId)
      .eq("is_active", true);

    if (!rivFetchErr && activeRivalries) {
      for (const riv of activeRivalries) {
        await supabase
          .from("rivalries")
          .update({ weeks_active: (riv.weeks_active || 0) + 1 })
          .eq("id", riv.id);
      }
    }

    return nextKeyHelper(nextWeek);
  },
};

function nextKeyHelper(val: number) {
  return val;
}
