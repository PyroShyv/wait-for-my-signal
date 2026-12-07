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
import {
  DEFAULT_STATE,
  normalizeCustomization,
  THEMES,
  themeCssVars,
  type CustomizationState,
  type LayoutConfig,
} from "@/lib/customization";
import { signedUrl } from "@/lib/storage";
import { useAuth } from "@/context/AuthContext";

type SaveStatus = "idle" | "saving" | "saved" | "error";

type CustomizationPatch = Partial<Omit<CustomizationState, "layout_config">> & {
  layout_config?: Partial<LayoutConfig>;
};

interface CustomizationContextValue {
  cfg: CustomizationState;
  save: (patch: CustomizationPatch) => void;
  status: SaveStatus;
  ready: boolean;
}

const SAVE_DELAY_MS = 500;

const CustomCtx = createContext<CustomizationContextValue | null>(null);

export function useCustomization(): CustomizationContextValue {
  const ctx = useContext(CustomCtx);
  if (!ctx) throw new Error("useCustomization deve ser usado dentro de CustomizationProvider");
  return ctx;
}

export function CustomizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [cfg, setCfg] = useState<CustomizationState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const latest = useRef<CustomizationState>(DEFAULT_STATE);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; flush: () => void } | null>(null);

  useEffect(() => {
    latest.current = DEFAULT_STATE;
    setCfg(DEFAULT_STATE);
    setReady(false);
    setStatus("idle");
    if (!userId) return;
    let alive = true;
    void supabase
      .from("user_customization")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        const loaded = normalizeCustomization(data);
        latest.current = loaded;
        setCfg(loaded);
        setReady(true);
      });
    return () => {
      alive = false;
      // Leaving the account with a change still waiting: send it now instead of dropping it.
      if (pending.current) {
        clearTimeout(pending.current.timer);
        pending.current.flush();
        pending.current = null;
      }
    };
  }, [userId]);

  const save = useCallback(
    (patch: CustomizationPatch) => {
      if (!userId) return;
      const next: CustomizationState = {
        ...latest.current,
        ...patch,
        layout_config: patch.layout_config
          ? { ...latest.current.layout_config, ...patch.layout_config }
          : latest.current.layout_config,
      };
      latest.current = next;
      setCfg(next);
      setStatus("saving");
      if (pending.current) clearTimeout(pending.current.timer);
      const flush = () => {
        pending.current = null;
        void supabase
          .from("user_customization")
          .upsert(
            {
              user_id: userId,
              theme: next.theme,
              background_url: next.background_url,
              primary_color: next.primary_color,
              secondary_color: next.secondary_color,
              font_family: next.font_family,
              layout_config: next.layout_config as unknown as NonNullable<Json>,
            },
            { onConflict: "user_id" },
          )
          .then(({ error }) => {
            // A newer change is already queued: let that one report the result.
            if (!pending.current) setStatus(error ? "error" : "saved");
          });
      };
      pending.current = { timer: setTimeout(flush, SAVE_DELAY_MS), flush };
    },
    [userId],
  );

  // Closing the tab right after a change: send it instead of losing it.
  useEffect(() => {
    const flushNow = () => {
      if (!pending.current) return;
      clearTimeout(pending.current.timer);
      pending.current.flush();
    };
    window.addEventListener("pagehide", flushNow);
    return () => window.removeEventListener("pagehide", flushNow);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    for (const [name, value] of Object.entries(themeCssVars(cfg))) {
      root.style.setProperty(name, value);
    }
    root.classList.toggle("dark", Boolean((THEMES[cfg.theme] ?? THEMES.vintage).isDark));
  }, [cfg]);

  useEffect(() => {
    let alive = true;
    const apply = (url: string | null) => {
      document.documentElement.style.setProperty("--wallpaper", url ? `url("${url}")` : "none");
      document.body.dataset["wall"] = url ? "1" : "0";
    };
    if (!cfg.background_url) {
      apply(null);
      return;
    }
    void signedUrl(cfg.background_url).then((url) => {
      if (alive) apply(url);
    });
    return () => {
      alive = false;
    };
  }, [cfg.background_url]);

  return <CustomCtx.Provider value={{ cfg, save, status, ready }}>{children}</CustomCtx.Provider>;
}
