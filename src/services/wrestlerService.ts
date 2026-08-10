import { supabase } from "../lib/supabase";

export const wrestlerService = {
  // 1. Obtener detalles básicos del luchador
  async getWrestlerDetail(rosterId: string) {
    const { data, error } = await supabase
      .from("save_roster")
      .select(
        `
        id,
        save_file_id,
        ring_level,
        mic,
        crowd,
        contract_weeks_left,
        wins,
        losses,
        main_class,
        secondary_class,
        wrestlers (
          id,
          name,
          image_url,
          gender,
          main_class
        )
      `,
      )
      .eq("id", rosterId)
      .single();

    if (error) throw error;

    // Normalizamos 'wrestlers' para que siempre sea un objeto único y no un arreglo
    const wrestlerObj = Array.isArray(data.wrestlers)
      ? data.wrestlers[0]
      : data.wrestlers;

    return {
      ...data,
      wrestlers: wrestlerObj,
    };
  },

  // 2. Obtener extras (Campeonato, Rivalidad, Última Lucha con Oponente, Trofeos)
  async getWrestlerExtras(rosterId: string, saveFileId: string) {
    try {
      // A. Campeonato Activo
      const { data: title } = await supabase
        .from("save_titles")
        .select("name, type")
        .eq("save_file_id", saveFileId)
        .eq("status", "active")
        .or(`holder_id.eq.${rosterId},holder_2_id.eq.${rosterId}`)
        .maybeSingle();

      // B. Rivalidad Activa
      const { data: rivPart } = await supabase
        .from("rivalry_participants")
        .select(
          `
          side,
          rivalries!inner (
            id,
            level,
            is_active
          )
        `,
        )
        .eq("roster_id", rosterId)
        .eq("rivalries.is_active", true)
        .maybeSingle();

      let activeRivalry = null;
      if (rivPart && rivPart.rivalries) {
        const { data: oppPart } = await supabase
          .from("rivalry_participants")
          .select(
            `
            roster:roster_id (
              wrestlers ( name )
            )
          `,
          )
          .eq("rivalry_id", (rivPart.rivalries as any).id)
          .neq("side", rivPart.side)
          .maybeSingle();

        let oppName = "Rival";
        const oppRoster: any = Array.isArray(oppPart?.roster)
          ? oppPart?.roster[0]
          : oppPart?.roster;

        if (oppRoster?.wrestlers) {
          const wrestlerObj = Array.isArray(oppRoster.wrestlers)
            ? oppRoster.wrestlers[0]
            : oppRoster.wrestlers;
          if (wrestlerObj?.name) oppName = wrestlerObj.name;
        }

        activeRivalry = {
          level: (rivPart.rivalries as any).level,
          opponentName: oppName,
        };
      }

      // C. Última Lucha + Búsqueda de Oponentes 🤼‍♂️
      const { data: lastSegmentPart } = await supabase
        .from("segment_participants")
        .select(
          `
          segment_id,
          team_number,
          is_winner,
          booking_segments!inner (
            week_number,
            rating,
            notes
          )
        `,
        )
        .eq("wrestler_id", rosterId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      let lastMatch = null;
      if (lastSegmentPart) {
        const seg: any = lastSegmentPart.booking_segments;

        // Buscamos los oponentes en el mismo segmento (diferente team_number o wrestler_id)
        const { data: oppParticipants } = await supabase
          .from("segment_participants")
          .select(
            `
            save_roster:wrestler_id (
              wrestlers ( name )
            )
          `,
          )
          .eq("segment_id", lastSegmentPart.segment_id)
          .neq("wrestler_id", rosterId);

        const oppNames: string[] = [];
        (oppParticipants || []).forEach((p: any) => {
          const rObj = Array.isArray(p.save_roster)
            ? p.save_roster[0]
            : p.save_roster;
          const wObj = Array.isArray(rObj?.wrestlers)
            ? rObj?.wrestlers[0]
            : rObj?.wrestlers;
          if (wObj?.name) oppNames.push(wObj.name);
        });

        const opponentText =
          oppNames.length > 0 ? `vs ${oppNames.join(", ")}` : "";

        lastMatch = {
          week: seg.week_number,
          isWinner: lastSegmentPart.is_winner,
          rating: seg.rating ? Number(seg.rating).toFixed(1) : "N/A",
          notes: seg.notes || "Lucha de Show Semanal",
          opponentText, // 👈 Nombre del oponente o rivales
        };
      }

      // D. Sala de Trofeos
      const { data: reigns } = await supabase
        .from("title_reigns")
        .select(
          `
          reign_number,
          won_week,
          lost_week,
          successful_defenses,
          save_titles ( name )
        `,
        )
        .or(`champion_id.eq.${rosterId},champion_2_id.eq.${rosterId}`)
        .order("won_week", { ascending: false });

      const trophyRoom = (reigns || []).map((r: any) => ({
        titleName: r.save_titles?.name || "Campeonato",
        reignNumber: r.reign_number,
        defenses: r.successful_defenses || 0,
        weeks: r.lost_week ? r.lost_week - r.won_week : "Actual",
      }));

      return {
        activeTitle: title ? title.name : null,
        activeRivalry,
        lastMatch,
        trophyRoom,
      };
    } catch (err: any) {
      console.error("Error obteniendo extras del luchador:", err.message);
      return {
        activeTitle: null,
        activeRivalry: null,
        lastMatch: null,
        trophyRoom: [],
      };
    }
  },

  // 3. Renovar Contrato
  async updateContract(
    rosterId: string,
    currentLeft: number,
    addedWeeks: number,
  ) {
    const { error } = await supabase
      .from("save_roster")
      .update({ contract_weeks_left: currentLeft + addedWeeks })
      .eq("id", rosterId);

    if (error) throw error;
  },

  // 4. Modificar Atributos
  async updateAttributes(params: {
    rosterId: string;
    wrestlerBaseId?: any;
    wins: number;
    losses: number;
    mainClass: string;
    secondaryClass: string;
    crowd: "face" | "heel";
    ringLevel: number;
    mic: number;
  }) {
    const { error } = await supabase
      .from("save_roster")
      .update({
        wins: params.wins,
        losses: params.losses,
        main_class: params.mainClass,
        secondary_class: params.secondaryClass,
        crowd: params.crowd,
        ring_level: params.ringLevel,
        mic: params.mic,
      })
      .eq("id", params.rosterId);

    if (error) throw error;
  },

  // 5. Liberar Luchador (En wrestlerService.ts)
  async releaseWrestler(rosterId: string) {
    try {
      // 1. Obtener el save_file_id de este contrato
      const { data: rosterRecord, error: rosterErr } = await supabase
        .from("save_roster")
        .select("save_file_id")
        .eq("id", rosterId)
        .single();

      if (rosterErr) throw rosterErr;
      const saveFileId = rosterRecord.save_file_id;

      // 2. Obtener la semana actual de la partida
      const { data: saveFile } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", saveFileId)
        .single();

      const currentWeek = saveFile?.current_week || 1;

      // 3. Dejar vacantes los títulos (holder_id o holder_2_id)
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

      // 4. Cerrar reinados activos en title_reigns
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

      // 5. Archivar rivalidades activas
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

      // 6. Cambiar estatus a 'released' en save_roster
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
