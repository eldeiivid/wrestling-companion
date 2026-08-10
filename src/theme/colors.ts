export const baseColors = {
  // Fondos oscuros estilo Arcade / Videojuego
  background: "#121212",
  surface: "#1E1E1E",
  surfaceLight: "#2A2A2A",
  border: "#333333",

  // Acentos clave de Wrestling
  gold: "#FFD700", // Cinturones / Campeonatos
  faceBlue: "#007AFF", // Esquina Face / Técnico
  heelRed: "#DC3545", // Esquina Heel / Rudo

  // Textos y estados
  text: "#FFFFFF",
  textMuted: "#A0A0A0",
  danger: "#FF3B30",
};

// Fallback para color de marca o tema por defecto de Auth
export const DEFAULT_BRAND_COLOR = "#E50914";

export const getBrandColor = (brandColorFromDb?: string) => {
  return brandColorFromDb || DEFAULT_BRAND_COLOR;
};
