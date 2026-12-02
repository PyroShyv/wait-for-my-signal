import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  CheckSquare,
  Crown,
  Heart,
  Home,
  Image,
  LogOut,
  Menu,
  Palette,
  Repeat,
  Search,
  Settings,
  Target,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { SignedImg } from "@/lib/storage";
import { today } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Início", icon: Home },
  { to: "/diario", label: "Diário", icon: BookOpen },
  { to: "/tarefas", label: "Tarefas", icon: CheckSquare },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/fotos", label: "Minhas Fotos", icon: Image },
  { to: "/habitos", label: "Hábitos", icon: Repeat },
  { to: "/favoritos", label: "Favoritos", icon: Heart },
  { to: "/personalizar", label: "Personalização", icon: Palette },
  { to: "/planos", label: "Planos", icon: Crown },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

type NavRoute = (typeof NAV_ITEMS)[number]["to"];

interface SearchHit {
  key: string;
  kind: string;
  title: string;
  to: NavRoute;
}

function SearchBox() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim().replace(/[,()%*]/g, " ");
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      const pattern = `%${term}%`;
      const [d, k, m, g, f] = await Promise.all([
        supabase
          .from("diary_entries")
          .select("id,title")
          .or(`title.ilike.${pattern},content.ilike.${pattern}`)
          .limit(4),
        supabase
          .from("tasks")
          .select("id,title")
          .or(`title.ilike.${pattern},description.ilike.${pattern}`)
          .limit(4),
        supabase
          .from("memories")
          .select("id,title")
          .or(`title.ilike.${pattern},description.ilike.${pattern}`)
          .limit(4),
        supabase
          .from("goals")
          .select("id,title")
          .or(`title.ilike.${pattern},description.ilike.${pattern}`)
          .limit(4),
        supabase
          .from("favorites")
          .select("id,title")
          .or(`title.ilike.${pattern},content.ilike.${pattern}`)
          .limit(4),
      ]);
      const tag = (
        rows: { id: string; title: string }[] | null,
        kind: string,
        to: NavRoute,
      ): SearchHit[] => (rows ?? []).map((r) => ({ key: `${kind}-${r.id}`, kind, title: r.title, to }));
      setResults([
        ...tag(d.data, "Diário", "/diario"),
        ...tag(k.data, "Tarefa", "/tarefas"),
        ...tag(m.data, "Lembrança", "/fotos"),
        ...tag(g.data, "Meta", "/metas"),
        ...tag(f.data, "Favorito", "/favoritos"),
      ]);
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="relative flex max-w-md flex-1 items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-muted-foreground shadow-xs">
      <Search className="size-4 shrink-0" aria-hidden="true" />
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        placeholder="Buscar por notas, tarefas, lembranças…"
        aria-label="Buscar em todo o cantinho"
        className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />
      <kbd className="hidden rounded border px-1.5 py-0.5 text-[11px] opacity-70 sm:inline">
        Ctrl K
      </kbd>
      {open && q.trim().length >= 2 && (
        <div className="cantinho-card absolute top-[calc(100%+8px)] right-0 left-0 z-40 max-h-80 overflow-y-auto border bg-popover p-1.5 text-popover-foreground">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">Nada encontrado.</p>
          ) : (
            results.map((r) => (
              <button
                key={r.key}
                type="button"
                onMouseDown={() => {
                  void navigate({ to: r.to });
                  setQ("");
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"
              >
                <Badge variant="secondary" className="shrink-0 text-[11px]">
                  {r.kind}
                </Badge>
                <span className="truncate">{r.title}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: string; title: string; due_date: string | null }[]>([]);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    void supabase
      .from("tasks")
      .select("id,title,due_date")
      .eq("completed", false)
      .not("due_date", "is", null)
      .lte("due_date", today())
      .order("due_date")
      .limit(8)
      .then(({ data }) => setItems(data ?? []));
  }, [location.pathname]);

  const todayIso = today();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          aria-label="Notificações de tarefas"
        >
          <Bell className="size-5" />
          {items.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {items.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-2">
        <div className="px-2 py-1.5 text-sm font-semibold">Para hoje e atrasadas</div>
        {items.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">Tudo em dia ♡</p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {items.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setOpen(false);
                  void navigate({ to: "/tarefas" });
                }}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary"
              >
                <span className="truncate">{t.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t.due_date && t.due_date < todayIso ? "atrasada" : "hoje"}
                </span>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { signOut } = useAuth();
  const { cfg } = useCustomization();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/login", replace: true });
  };

  return (
    <div className="flex h-full flex-col gap-1 p-3">
      <Link
        to="/"
        onClick={onNavigate}
        className="mb-3 flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-secondary/60"
      >
        <span className="text-2xl" aria-hidden="true">
          {cfg.layout_config.brandIcon || "🎀"}
        </span>
        <div className="font-display text-lg leading-tight font-semibold text-foreground">
          Meu
          <br />
          Cantinho ♡
        </div>
      </Link>

      <nav className="flex flex-col gap-0.5" aria-label="Menu principal">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-secondary font-semibold text-secondary-foreground"
                  : "text-foreground/85 hover:bg-secondary/70 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="cantinho-card mt-auto mb-2 border bg-card p-3 text-center">
        <p className="text-xs text-muted-foreground">Personalize seu espaço!</p>
        <Button
          size="sm"
          className="mt-2 w-full rounded-full"
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/personalizar" });
          }}
        >
          <Palette className="mr-1.5 size-3.5" />
          Personalizar
        </Button>
      </div>

      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <LogOut className="size-4" aria-hidden="true" />
        <span>Sair</span>
      </button>
    </div>
  );
}

export function AppLayout() {
  const { profile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const initial = useMemo(
    () => ((profile?.name || "?").trim()[0] || "?").toUpperCase(),
    [profile?.name],
  );

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="cantinho-chrome sticky top-0 hidden h-screen overflow-y-auto border-r bg-sidebar md:block">
        <SidebarBody />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
          <SidebarBody onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0">
        <header className="cantinho-chrome sticky top-0 z-20 flex items-center gap-3 border-b bg-background/85 px-4 py-2.5 backdrop-blur-md md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu className="size-5" />
          </Button>
          <SearchBox />
          <div className="ml-auto flex items-center gap-2">
            <NotificationsBell />
            <button
              type="button"
              onClick={() => void navigate({ to: "/configuracoes" })}
              aria-label="Abrir perfil e configurações"
              className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-foreground text-sm font-semibold text-background shadow-xs transition-transform hover:scale-105"
            >
              {profile?.avatar_url ? (
                <SignedImg path={profile.avatar_url} alt="" className="size-full object-cover" />
              ) : (
                initial
              )}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-5 pb-14 md:px-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}