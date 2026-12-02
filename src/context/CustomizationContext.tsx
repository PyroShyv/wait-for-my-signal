import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { signedUrl } from "@/lib/storage";
import { useAuth } from "@/context/AuthContext";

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

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface CustomizationContextValue {
  cfg: CustomizationState;
  save: (
    patch: Partial<Omit<CustomizationState, "layout_config">> & {
      layout_config?: Partial<LayoutConfig>;
    },
  ) => void;
  updateWidgets: (fn: (widgets: WidgetItem[]) => WidgetItem[]) => void;
  status: SaveStatus;
  ready: boolean;
}

const DEFAULT_STATE: CustomizationState = {
  theme: "vintage",
  background_url: null,
  primary_color: null,
  secondary_color: null,
  font_family: null,
  layout_config: DEFAULT_LAYOUT,
};

const CustomCtx = createContext<CustomizationContextValue | null>(null);

export function useCustomization(): CustomizationContextValue {
  const ctx = useContext(CustomCtx);
  if (!ctx) throw new Error("useCustomization deve ser usado dentro de CustomizationProvider");
  return ctx;
}

function readableForeground(hex: string): string {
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

export function CustomizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cfg, setCfg] = useState<CustomizationState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const ref = useRef<CustomizationState>(DEFAULT_STATE);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!user) {
      ref.current = DEFAULT_STATE;
      setCfg(DEFAULT_STATE);
      setReady(false);
      setStatus("idle");
      return;
    }
    let alive = true;
    void (async () => {
      const { data } = await supabase
        .from("user_customization")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!alive) return;
      const rawLayout =
        data?.layout_config &&
        typeof data.layout_config === "object" &&
        !Array.isArray(data.layout_config)
          ? (data.layout_config as Partial<LayoutConfig>)
          : {};
      const mergedLayout: LayoutConfig = {
        ...DEFAULT_LAYOUT,
        ...rawLayout,
        widgets: Array.isArray(rawLayout.widgets) ? rawLayout.widgets : DEFAULT_LAYOUT.widgets,
        customStickers: Array.isArray(rawLayout.customStickers) ? rawLayout.customStickers : [],
      };
      const merged: CustomizationState = {
        theme: isThemeKey(data?.theme) ? data.theme : "vintage",
        background_url: data?.background_url ?? null,
        primary_color: data?.primary_color ?? null,
        secondary_color: data?.secondary_color ?? null,
        font_family: data?.font_family ?? null,
        layout_config: mergedLayout,
      };
      ref.current = merged;
      setCfg(merged);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const save = useCallback(
    (
      patch: Partial<Omit<CustomizationState, "layout_config">> & {
        layout_config?: Partial<LayoutConfig>;
      },
    ) => {
      if (!user) return;
      const next: CustomizationState = {
        ...ref.current,
        ...patch,
        layout_config: patch.layout_config
          ? { ...ref.current.layout_config, ...patch.layout_config }
          : ref.current.layout_config,
      };
      ref.current = next;
      setCfg(next);
      setStatus("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        const current = ref.current;
        const { error } = await supabase.from("user_customization").upsert(
          {
            user_id: user.id,
            theme: current.theme,
            background_url: current.background_url,
            primary_color: current.primary_color,
            secondary_color: current.secondary_color,
            font_family: current.font_family,
            layout_config: current.layout_config as unknown as NonNullable<Json>,
          },
          { onConflict: "user_id" },
        );
        setStatus(error ? "error" : "saved");
      }, 500);
    },
    [user],
  );

  /** Altera a lista de widgets partindo do estado mais recente, não do último render. */
  const updateWidgets = useCallback(
    (fn: (widgets: WidgetItem[]) => WidgetItem[]) => {
      const current = ref.current.layout_config.widgets;
      const next = fn(current);
      if (next !== current) save({ layout_config: { widgets: next } });
    },
    [save],
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const t = THEMES[cfg.theme] ?? THEMES.vintage;
    const lc = cfg.layout_config;
    const primary = cfg.primary_color || t.primary;
    const secondary = cfg.secondary_color || t.secondary;
    const onPrimary = readableForeground(primary);
    const onSecondary = t.isDark ? t.text : readableForeground(secondary);

    const set = (k: string, v: string) => root.style.setProperty(k, v);
    set("--background", t.bg);
    set("--foreground", t.text);
    set("--card", t.card);
    set("--card-foreground", t.text);
    set("--popover", t.card);
    set("--popover-foreground", t.text);
    set("--primary", primary);
    set("--primary-foreground", onPrimary);
    set("--secondary", secondary);
    set("--secondary-foreground", onSecondary);
    set("--muted", secondary);
    set("--muted-foreground", t.muted);
    set("--accent", secondary);
    set("--accent-foreground", onSecondary);
    set("--border", t.border);
    set("--input", t.input);
    set("--ring", primary);
    set("--sidebar", t.sidebar);
    set("--sidebar-foreground", t.text);
    set("--sidebar-primary", primary);
    set("--sidebar-primary-foreground", onPrimary);
    set("--sidebar-accent", secondary);
    set("--sidebar-accent-foreground", onSecondary);
    set("--sidebar-border", t.border);
    set("--sidebar-ring", primary);
    set("--font-head", `'${cfg.font_family || t.head}', Georgia, serif`);
    set("--font-body", `'${lc.bodyFont || "Nunito"}', system-ui, sans-serif`);
    set("--radius", RADII[lc.cardStyle] ?? RADII.soft);
    set("--scale", String(lc.fontScale || 1));
    root.classList.toggle("dark", Boolean(t.isDark));
  }, [cfg]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    let alive = true;
    if (!cfg.background_url) {
      document.documentElement.style.setProperty("--wallpaper", "none");
      document.body.dataset["wall"] = "0";
      return;
    }
    void signedUrl(cfg.background_url).then((u) => {
      if (!alive) return;
      document.documentElement.style.setProperty("--wallpaper", u ? `url("${u}")` : "none");
      document.body.dataset["wall"] = u ? "1" : "0";
    });
    return () => {
      alive = false;
    };
  }, [cfg.background_url]);

  return (
    <CustomCtx.Provider value={{ cfg, save, updateWidgets, status, ready }}>
      {children}
    </CustomCtx.Provider>
  );
}
