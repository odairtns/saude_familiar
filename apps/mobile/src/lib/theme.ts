export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  bg: string;
  card: string;
  cardBorder: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  successSoft: string;
  inputBg: string;
  inputBorder: string;
  tabBarBg: string;
}

export const LIGHT_THEME: ThemeColors = {
  bg: "#F8FAFC",
  card: "#FFFFFF",
  cardBorder: "#E2E8F0",
  text: "#0F172A",
  textMuted: "#64748B",
  primary: "#0D9488",
  primarySoft: "#F0FDFA",
  primaryText: "#0F766E",
  danger: "#E11D48",
  dangerSoft: "#FFF1F2",
  warning: "#D97706",
  warningSoft: "#FFFBEB",
  success: "#059669",
  successSoft: "#ECFDF5",
  inputBg: "#FFFFFF",
  inputBorder: "#CBD5E1",
  tabBarBg: "#FFFFFF"
};

export const DARK_THEME: ThemeColors = {
  bg: "#020617",
  card: "#0F172A",
  cardBorder: "#1E293B",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  primary: "#14B8A6",
  primarySoft: "#042F2E",
  primaryText: "#5EEAD4",
  danger: "#FB7185",
  dangerSoft: "#4C0519",
  warning: "#FBBF24",
  warningSoft: "#451A03",
  success: "#34D399",
  successSoft: "#022C22",
  inputBg: "#020617",
  inputBorder: "#334155",
  tabBarBg: "#0F172A"
};

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === "dark" ? DARK_THEME : LIGHT_THEME;
}
