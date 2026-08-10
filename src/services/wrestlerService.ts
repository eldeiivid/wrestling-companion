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

    const wrestlerObj = Array.isArray(data.wrestlers)
      ? data.wrestlers[0]
      : data.wrestlers;

    return {
      ...data,
      wrestlers: wrestlerObj,
    };
  },

  // 2. Obtener extras (Campeonato con imagen, Rivalidad, Última Lucha, Trofeos con imagen)
  async getWrestlerExtras(rosterId: string, saveFileId: string) {
    try {
      // A. Campeonato Activo (uniendo championships)
      const { data: titleData } = await supabase
        .from("save_titles")
        .select("name, type, championships(image_url)")
        .eq("save_file_id", saveFileId)
        .eq("status", "active")
        .or(`holder_id.eq.${rosterId},holder_2_id.eq.${rosterId}`)
        .maybeSingle();

      let activeTitle = null;
      if (titleData) {
        const champImg = Array.isArray(titleData.championships)
          ? titleData.championships[0]?.image_url
          : (titleData.championships as any)?.image_url;

        activeTitle = {
          name: titleData.name,
          image_url: champImg,
        };
      }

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

      // C. Última Lucha + Oponente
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
          opponentText,
        };
      }

      // D. Sala de Trofeos (Historial con imagen oficial del cinturón)
      const { data: reigns } = await supabase
        .from("title_reigns")
        .select(
          `
          reign_number,
          won_week,
          lost_week,
          successful_defenses,
          save_titles (
            name,
            championships (
              image_url
            )
          )
        `,
        )
        .or(`champion_id.eq.${rosterId},champion_2_id.eq.${rosterId}`)
        .order("won_week", { ascending: false });

      const trophyRoom = (reigns || []).map((r: any) => {
        const st = Array.isArray(r.save_titles)
          ? r.save_titles[0]
          : r.save_titles;
        const champObj = Array.isArray(st?.championships)
          ? st.championships[0]
          : st?.championships;
        const beltImg = champObj?.image_url;

        return {
          titleName: st?.name || "Campeonato",
          reignNumber: r.reign_number,
          defenses: r.successful_defenses || 0,
          weeks: r.lost_week ? r.lost_week - r.won_week : "Actual",
          imageUrl: beltImg,
        };
      });

      return {
        activeTitle,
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

  // 3. Renovar Contrato (Soporta 2 o 3 argumentos perfectamente)
  async updateContract(
    rosterId: string,
    currentLeftOrAddedWeeks: number,
    addedWeeks?: number,
  ) {
    let finalWeeksToAdd =
      addedWeeks !== undefined ? addedWeeks : currentLeftOrAddedWeeks;
    let currentLeft = 0;

    if (addedWeeks !== undefined) {
      currentLeft = currentLeftOrAddedWeeks;
    } else {
      const { data } = await supabase
        .from("save_roster")
        .select("contract_weeks_left")
        .eq("id", rosterId)
        .single();
      currentLeft = data?.contract_weeks_left || 0;
    }

    const { error } = await supabase
      .from("save_roster")
      .update({ contract_weeks_left: currentLeft + finalWeeksToAdd })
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

  // 5. Liberar Luchador
  async releaseWrestler(rosterId: string) {
    try {
      const { data: rosterRecord, error: rosterErr } = await supabase
        .from("save_roster")
        .select("save_file_id")
        .eq("id", rosterId)
        .single();

      if (rosterErr) throw rosterErr;
      const saveFileId = rosterRecord.save_file_id;

      const { data: saveFile } = await supabase
        .from("save_files")
        .select("current_week")
        .eq("id", saveFileId)
        .single();

      const currentWeek = saveFile?.current_week || 1;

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
