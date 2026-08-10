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
  rivalry_number: number; // 👈 Número de parte del feudo (Parte 1, Parte 2, etc.)
  avgRating?: string; // 👈 Promedio de estrellas calculado de las luchas del feudo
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
  // 1. OBTENER RIVALIDADES CON PROMEDIO DE ESTRELLAS Y NÚMERO DE PARTE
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
    if (!data) return [];

    // Calcular por cada rivalidad su calificación promedio (estrellas ⭐) en booking_segments
    const rivalriesWithRatings = await Promise.all(
      data.map(async (riv) => {
        const { data: segments } = await supabase
          .from("booking_segments")
          .select("rating")
          .eq("rivalry_id", riv.id);

        let avgRating = "0.0";
        if (segments && segments.length > 0) {
          const validRatings = segments
            .map((s) => Number(s.rating))
            .filter((r) => !isNaN(r) && r > 0);

          if (validRatings.length > 0) {
            const sum = validRatings.reduce((acc, curr) => acc + curr, 0);
            avgRating = (sum / validRatings.length).toFixed(1);
          }
        }

        return {
          ...riv,
          avgRating,
        };
      }),
    );

    return rivalriesWithRatings;
  },

  // 2. OBTENER RIVALIDAD POR ID
  getRivalryById: async (
    rivalryId: string,
  ): Promise<Rivalry & { segments?: any[] }> => {
    // 1. Obtener datos de la rivalidad y sus participantes oficiales
    const { data: rivalry, error } = await supabase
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

    // Extraer los roster_id oficiales de este feudo
    const officialRosterIds = (rivalry.participants || []).map(
      (p: any) => p.roster_id,
    );

    // 2. Obtener los segmentos asociados directamente a este rivalry_id
    const { data: segments } = await supabase
      .from("booking_segments")
      .select(
        `
        id,
        week_number,
        segment_order,
        type,
        rating,
        notes,
        segment_participants (
          is_winner,
          team_number,
          wrestler_id,
          save_roster:wrestler_id (
            wrestlers ( name, image_url )
          )
        )
      `,
      )
      .eq("rivalry_id", rivalryId)
      .order("week_number", { ascending: false });

    // 3. Filtrar estrictamente para asegurar que al menos uno de los participantes del segmento
    // sea parte oficial de este feudo (evita que aparezcan luchas ajenas)
    const validSegments = (segments || []).filter((seg: any) => {
      const segParticipants = seg.segment_participants || [];
      return segParticipants.some((sp: any) =>
        officialRosterIds.includes(sp.wrestler_id),
      );
    });

    return {
      ...rivalry,
      segments: validSegments,
    };
  },

  // 3. CREAR RIVALIDAD (Con cálculo automático de rivalry_number / Parte X)
  createRivalry: async (params: CreateRivalryParams) => {
    const { saveFileId, type, level = 1, createdWeek, sideA, sideB } = params;
    const expectedCount = type === "single" ? 1 : 2;

    if (sideA.length !== expectedCount || sideB.length !== expectedCount) {
      throw new Error(`Se requieren ${expectedCount} luchador(es) por bando.`);
    }

    // Calcular automáticamente cuántas rivalidades previas han tenido estos luchadores en esta partida
    // Unimos los participantes para ver si alguno del Bando A ya se enfrentó a alguno del Bando B antes.
    let nextRivalryNumber = 1;
    try {
      const { data: pastRivalries } = await supabase
        .from("rivalry_participants")
        .select(
          `
          rivalry_id,
          rivalries!inner (
            save_file_id,
            rivalry_number
          )
        `,
        )
        .eq("rivalries.save_file_id", saveFileId)
        .in("roster_id", [...sideA, ...sideB]);

      if (pastRivalries && pastRivalries.length > 0) {
        // Contamos cuántas rivalidades previas únicas involucran a estos luchadores
        const uniqueRivIds = new Set(
          pastRivalries.map((p: any) => p.rivalry_id),
        );
        nextRivalryNumber = uniqueRivIds.size + 1;
      }
    } catch (err) {
      console.warn(
        "⚠️ No se pudo calcular el historial previo, asignando Parte 1 por defecto.",
        err,
      );
    }

    // Insertar la rivalidad con su número de parte correspondiente
    const { data: rivalry, error: rivalryError } = await supabase
      .from("rivalries")
      .insert({
        save_file_id: saveFileId,
        type,
        level,
        is_active: true,
        created_at_week: createdWeek,
        weeks_active: 0,
        rivalry_number: nextRivalryNumber, // 👈 Guardamos si es Parte 1, Parte 2, etc.
      })
      .select()
      .single();

    if (rivalryError) throw new Error(rivalryError.message);

    // Insertar los participantes de ambos bandos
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

  // 4. CAMBIAR NIVEL DE RIVALIDAD (1 a 4)
  updateLevel: async (rivalryId: string, newLevel: number) => {
    const validLevel = Math.min(4, Math.max(1, newLevel));
    const { error } = await supabase
      .from("rivalries")
      .update({ level: validLevel })
      .eq("id", rivalryId);

    if (error) throw new Error(error.message);
    return true;
  },

  // 5. FINALIZAR RIVALIDAD
  endRivalry: async (rivalryId: string) => {
    const { error } = await supabase
      .from("rivalries")
      .update({ is_active: false })
      .eq("id", rivalryId);

    if (error) throw new Error(error.message);
    return true;
  },
};
