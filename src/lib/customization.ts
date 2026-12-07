import type { Database } from "@/integrations/supabase/types";

export type ThemeKey =
  "vintage" | "coquette" | "clean" | "dark" | "cottagecore" | "minimalista" | "pinterest" | "soft";

export interface ThemeSpec {
  label: string;
  bg: string;
  card: string;
  text: string;
  muted: string;
  primary: string;
  secondary: string;
  sidebar: string;
  border: string;
  input: string;
  head: string;
  isDark?: boolean;
}

export const THEMES: Record<ThemeKey, ThemeSpec> = {
  vintage: {
    label: "Vintage",
    bg: "#F5EFE6",
    card: "#FFFBF5",
    text: "#4A382E",
    muted: "#7A604E",
    primary: "#C99A94",
    secondary: "#E6D5C3",
    sidebar: "#F0E6D8",
    border: "rgba(74, 56, 46, 0.14)",
    input: "rgba(74, 56, 46, 0.22)",
    head: "Playfair Display",
  },
  coquette: {
    label: "Coquette",
    bg: "#FFF1F4",
    card: "#FFFFFF",
    text: "#5B3A44",
    muted: "#875765",
    primary: "#D9829B",
    secondary: "#F8D7E0",
    sidebar: "#FDE7ED",
    border: "rgba(91, 58, 68, 0.14)",
    input: "rgba(91, 58, 68, 0.22)",
    head: "Cormorant Garamond",
  },
  clean: {
    label: "Clean",
    bg: "#F6F7F9",
    card: "#FFFFFF",
    text: "#1F2630",
    muted: "#596270",
    primary: "#4B7FE8",
    secondary: "#E3EAF8",
    sidebar: "#EEF1F6",
    border: "rgba(31, 38, 48, 0.12)",
    input: "rgba(31, 38, 48, 0.2)",
    head: "DM Serif Display",
  },
  dark: {
    label: "Dark Academia",
    bg: "#1F1914",
    card: "#2C231C",
    text: "#F2E8D9",
    muted: "#CAB79E",
    primary: "#C4936E",
    secondary: "#3D3127",
    sidebar: "#261E18",
    border: "rgba(242, 232, 217, 0.18)",
    input: "rgba(242, 232, 217, 0.24)",
    head: "Cormorant Garamond",
    isDark: true,
  },
  cottagecore: {
    label: "Cottagecore",
    bg: "#EEF0E2",
    card: "#FAFBF3",
    text: "#343E25",
    muted: "#5B6745",
    primary: "#768953",
    secondary: "#DCE3C6",
    sidebar: "#E6E9D7",
    border: "rgba(52, 62, 37, 0.15)",
    input: "rgba(52, 62, 37, 0.22)",
    head: "Lora",
  },
  minimalista: {
    label: "Minimalista",
    bg: "#FAFAFA",
    card: "#FFFFFF",
    text: "#161616",
    muted: "#5E5E5E",
    primary: "#222222",
    secondary: "#EAEAEA",
    sidebar: "#F2F2F2",
    border: "rgba(22, 22, 22, 0.12)",
    input: "rgba(22, 22, 22, 0.22)",
    head: "DM Serif Display",
  },
  pinterest: {
    label: "Pinterest Aesthetic",
    bg: "#F3E9E2",
    card: "#FFFDFB",
    text: "#4A382E",
    muted: "#7A5F4E",
    primary: "#C96B61",
    secondary: "#EBD6CB",
    sidebar: "#EFE1D7",
    border: "rgba(74, 56, 46, 0.14)",
    input: "rgba(74, 56, 46, 0.22)",
    head: "Playfair Display",
  },
  soft: {
    label: "Soft",
    bg: "#EEF2FB",
    card: "#FFFFFF",
    text: "#35405C",
    muted: "#5F6C8C",
    primary: "#6E8EDB",
    secondary: "#DDE6F8",
    sidebar: "#E6ECFA",
    border: "rgba(53, 64, 92, 0.14)",
    input: "rgba(53, 64, 92, 0.22)",
    head: "Quicksand",
  },
};

export const HEAD_FONTS = [
  "Playfair Display",
  "Cormorant Garamond",
  "DM Serif Display",
  "Lora",
  "Quicksand",
  "Caveat",
  "Nunito",
] as const;

export const BODY_FONTS = ["Nunito", "Quicksand", "Lora", "Inter"] as const;

export const RADII = {
  square: "0.375rem",
  soft: "1.125rem",
  round: "1.75rem",
} as const;

export const PRESET_BRAND_ICONS = [
  "🎀",
  "🌷",
  "🧸",
  "☕",
  "🕯️",
  "🌙",
  "🦋",
  "🍓",
  "📖",
  "✨",
] as const;

export type WidgetSize = "sm" | "md" | "lg";
export type WidgetType =
  | "weather"
  | "calendar"
  | "tasks"
  | "goals"
  | "habits"
  | "memories"
  | "quote"
  | "notes"
  | "music"
  | "sticker"
  | "personalize";

export interface WidgetItem {
  id: string;
  type: WidgetType;
  size: WidgetSize;
  data?: Record<string, unknown>;
}

export interface CustomSticker {
  id: string;
  label: string;
  path: string;
}

export interface LayoutConfig {
  widgets: WidgetItem[];
  cardStyle: keyof typeof RADII;
  fontScale: number;
  bodyFont: string;
  brandIcon: string;
  customStickers: CustomSticker[];
}

export interface CustomizationState {
  theme: ThemeKey;
  background_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  font_family: string | null;
  layout_config: LayoutConfig;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  widgets: [
    { id: "w1", type: "weather", size: "sm" },
    { id: "w2", type: "tasks", size: "sm" },
    { id: "w3", type: "goals", size: "sm" },
    { id: "w4", type: "music", size: "sm" },
    { id: "w5", type: "memories", size: "md" },
    { id: "w6", type: "quote", size: "sm" },
    { id: "w7", type: "personalize", size: "sm" },
  ],
  cardStyle: "soft",
  fontScale: 1,
  bodyFont: "Nunito",
  brandIcon: "🎀",
  customStickers: [],
};

export const DEFAULT_STATE: CustomizationState = {
  theme: "vintage",
  background_url: null,
  primary_color: null,
  secondary_color: null,
  font_family: null,
  layout_config: DEFAULT_LAYOUT,
};

export function readableForeground(hex: string): string {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!m) return "#ffffff";
  const r = parseInt(m[1] ?? "0", 16);
  const g = parseInt(m[2] ?? "0", 16);
  const b = parseInt(m[3] ?? "0", 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 165 ? "#241913" : "#ffffff";
}

function isThemeKey(v: string | null | undefined): v is ThemeKey {
  return Boolean(v && v in THEMES);
}

export const WIDGET_TYPES: Record<WidgetType, string> = {
  weather: "Data e clima",
  calendar: "Calendário",
  tasks: "Minhas Tarefas",
  goals: "Minhas Metas",
  habits: "Hábitos",
  memories: "Minhas Lembranças",
  quote: "Frase favorita",
  notes: "Anotações",
  music: "Música / playlist",
  sticker: "Figurinha",
  personalize: "Personalização",
};

type CustomizationRow = Database["public"]["Tables"]["user_customization"]["Row"];

/** Turns the saved row (or nothing) into a complete state, filling gaps with defaults. */
export function normalizeCustomization(
  data: Partial<CustomizationRow> | null | undefined,
): CustomizationState {
  const raw = data?.layout_config;
  const rawLayout: Partial<LayoutConfig> =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Partial<LayoutConfig>) : {};
  return {
    theme: isThemeKey(data?.theme) ? data.theme : "vintage",
    background_url: data?.background_url ?? null,
    primary_color: data?.primary_color ?? null,
    secondary_color: data?.secondary_color ?? null,
    font_family: data?.font_family ?? null,
    layout_config: {
      ...DEFAULT_LAYOUT,
      ...rawLayout,
      widgets: Array.isArray(rawLayout.widgets) ? rawLayout.widgets : DEFAULT_LAYOUT.widgets,
      customStickers: Array.isArray(rawLayout.customStickers) ? rawLayout.customStickers : [],
    },
  };
}

/** CSS variables that paint the chosen theme, colors, fonts and card shape. */
export function themeCssVars(cfg: CustomizationState): Record<string, string> {
  const t = THEMES[cfg.theme] ?? THEMES.vintage;
  const lc = cfg.layout_config;
  const primary = cfg.primary_color || t.primary;
  const secondary = cfg.secondary_color || t.secondary;
  const onPrimary = readableForeground(primary);
  const onSecondary = t.isDark ? t.text : readableForeground(secondary);
  return {
    "--background": t.bg,
    "--foreground": t.text,
    "--card": t.card,
    "--card-foreground": t.text,
    "--popover": t.card,
    "--popover-foreground": t.text,
    "--primary": primary,
    "--primary-foreground": onPrimary,
    "--secondary": secondary,
    "--secondary-foreground": onSecondary,
    "--muted": secondary,
    "--muted-foreground": t.muted,
    "--accent": secondary,
    "--accent-foreground": onSecondary,
    "--border": t.border,
    "--input": t.input,
    "--ring": primary,
    "--sidebar": t.sidebar,
    "--sidebar-foreground": t.text,
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": onPrimary,
    "--sidebar-accent": secondary,
    "--sidebar-accent-foreground": onSecondary,
    "--sidebar-border": t.border,
    "--sidebar-ring": primary,
    "--font-head": `'${cfg.font_family || t.head}', Georgia, serif`,
    "--font-body": `'${lc.bodyFont || "Nunito"}', system-ui, sans-serif`,
    "--radius": RADII[lc.cardStyle] ?? RADII.soft,
    "--scale": String(lc.fontScale || 1),
  };
}
