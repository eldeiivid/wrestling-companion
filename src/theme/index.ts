import { baseColors, getBrandColor, DEFAULT_BRAND_COLOR } from "./colors";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
  weights: {
    regular: "400" as const,
    semibold: "600" as const,
    bold: "800" as const,
    heavy: "900" as const,
  },
};

export { baseColors, getBrandColor, DEFAULT_BRAND_COLOR };
