export interface FormattedNews {
  badge: string;
  color: string;
  title: string;
  description: string;
}

export function formatNewsItem(
  type: string,
  metadata: Record<string, any>,
): FormattedNews {
  const cleanType = (type || "").toUpperCase().trim();

  switch (cleanType) {
    case "TITLE_CHANGE":
      return {
        badge: "CAMBIO TITULAR",
        color: "#FFD700", // Dorado
        title: `¡Nuevo Campeón de ${metadata.title || "TÍTULO"}!`,
        description:
          metadata.winner && metadata.loser
            ? `¡Nuevo monarca! ${metadata.winner} derrotó a ${metadata.loser} para coronarse campeón de ${metadata.title || "el campeonato"}.`
            : metadata.message ||
              `Nuevo campeón coronado en ${metadata.title || "el campeonato"}.`,
      };

    case "SUCCESSFUL_DEFENSE":
      return {
        badge: "DEFENSA EXITOSA",
        color: "#2E7D32", // Verde
        title: `¡Retención de ${metadata.title || "Título"}!`,
        description: metadata.champion
          ? `${metadata.champion} defendió con éxito el campeonato ${metadata.title || "en juego"} (Defensa #${metadata.defenses || 1}).`
          : metadata.message ||
            `Defensa exitosa del campeonato ${metadata.title || ""}.`,
      };

    case "WIN_STREAK":
      return {
        badge: "RACHA",
        color: "#007AFF", // Azul
        title: "En Racha Ganadora",
        description:
          metadata.message || "Una superestrella encadena múltiples victorias.",
      };

    case "LOSE_STREAK":
      return {
        badge: "MOMENTO DIFÍCIL",
        color: "#C62828", // Rojo
        title: "Racha Negativa",
        description:
          metadata.message || "La superestrella atraviesa una mala racha.",
      };

    case "MATCH_OF_THE_NIGHT":
      return {
        badge: "CALIDAD ESTELAR",
        color: "#E50914", // Rojo WWE
        title: "¡Lucha Memorable!",
        description:
          metadata.message ||
          `Combate calificado con ${metadata.rating || "excelentes"} estrellas.`,
      };

    case "SUCCESSFUL_SHOW":
      return {
        badge: "EVENTO ÉXITO",
        color: "#E50914",
        title: "Gran Evento Semanal",
        description:
          metadata.message || "El show obtuvo una calificación sobresaliente.",
      };

    case "HISTORIC_DEFENSES":
      return {
        badge: "RÉCORD HISTÓRICO",
        color: "#9C27B0", // Morado
        title: "Defensas Legendarias",
        description:
          metadata.message || "Se han alcanzado múltiples defensas exitosas.",
      };

    case "FIRST_TITLE":
      return {
        badge: "PRIMER TÍTULO",
        color: "#FF9800", // Naranja
        title: "¡Gloria Inesperada!",
        description:
          metadata.message || "Un luchador consigue su primer campeonato.",
      };

    case "HISTORIC_REIGN":
      return {
        badge: "FEUDO HISTÓRICO",
        color: "#673AB7", // Índigo
        title: "Guerra Prolongada",
        description:
          metadata.message || "Una rivalidad ha superado las 6 semanas.",
      };

    case "FINANCIAL_SUCCESS":
      return {
        badge: "FINANZAS",
        color: "#4CAF50", // Verde
        title: "Éxito Económico",
        description: metadata.message || "El show generó excelentes ganancias.",
      };

    case "FINANCIAL_LOSS":
      return {
        badge: "ALERTA FINANCIERA",
        color: "#E65100", // Naranja oscuro
        title: "Déficit en Caja",
        description: metadata.message || "El evento registró pérdidas.",
      };

    default:
      return {
        badge: "NOTICIA",
        color: "#555555",
        title: "Actualización de la Marca",
        description:
          metadata.message ||
          "Novedades recientes en el panorama de la empresa.",
      };
  }
}
