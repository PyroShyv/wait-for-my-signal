import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Flame, ImagePlus, Music, Palette, Play, Plus, Search, Square } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { useMusic } from "@/context/MusicContext";
import type { WidgetItem } from "@/lib/customization";
import { useHabits, useTable } from "@/lib/data";
import { toEmbedUrl } from "@/lib/links";
import { searchSongs } from "@/lib/music.functions";
import { youtubeWatchUrl, type SongHit } from "@/lib/youtube-search";
import { PRIO_LABELS } from "@/lib/tasks";
import { iso, today } from "@/lib/dates";
import { uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function WidgetHead({
  title,
  to,
  icon,
}: {
  title: string;
  to?: "/tarefas" | "/metas" | "/habitos" | "/fotos";
  icon?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {icon}
      <h3 className="font-display flex-1 text-base font-semibold text-foreground">{title}</h3>
      {to && (
        <Link to={to} className="text-xs font-medium text-primary hover:underline">
          Ver todas →
        </Link>
      )}
    </div>
  );
}

function describeWmo(code: number): [string, string] {
  if (code === 0) return ["☀️", "Ensolarado"];
  if (code <= 3) return ["⛅", "Parcialmente nublado"];
  if (code <= 48) return ["🌫️", "Neblina"];
  if (code <= 67) return ["🌧️", "Chuva"];
  if (code <= 77) return ["❄️", "Neve"];
  if (code <= 82) return ["🌦️", "Pancadas"];
  return ["⛈️", "Tempestade"];
}

function WeatherWidget({
  data,
  onData,
}: {
  data?: Record<string, unknown>;
  onData: (patch: Record<string, unknown>) => void;
}) {
  const [weather, setWeather] = useState<{ temperature_2m: number; weather_code: number } | null>(
    null,
  );
  const [err, setErr] = useState("");
  const lat = typeof data?.["lat"] === "number" ? data["lat"] : null;
  const lon = typeof data?.["lon"] === "number" ? data["lon"] : null;

  useEffect(() => {
    if (lat == null || lon == null) return;
    let alive = true;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`,
    )
      .then((r) => {
        if (!r.ok) throw new Error("weather request failed");
        return r.json();
      })
      .then((j: { current?: { temperature_2m: number; weather_code: number } }) => {
        if (alive && j.current) setWeather(j.current);
      })
      .catch(() => {
        if (alive) setErr("Clima indisponível.");
      });
    return () => {
      alive = false;
    };
  }, [lat, lon]);

  const enableLocation = () => {
    if (!navigator.geolocation) {
      setErr("Localização indisponível neste navegador.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        onData({
          lat: Number(p.coords.latitude.toFixed(2)),
          lon: Number(p.coords.longitude.toFixed(2)),
        }),
      () => setErr("Permissão de localização negada."),
    );
  };

  const now = new Date();
  const [emoji, label] = weather ? describeWmo(weather.weather_code) : ["", ""];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3.5">
        <div className="font-display text-5xl leading-none font-semibold text-foreground">
          {now.getDate()}
        </div>
        <div>
          <div className="text-sm font-medium capitalize text-foreground">
            {now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
          </div>
          <div className="text-xs capitalize text-muted-foreground">
            {now.toLocaleDateString("pt-BR", { weekday: "long" })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {weather ? (
          <>
            <span className="text-2xl" aria-hidden="true">
              {emoji}
            </span>
            <span className="text-lg font-semibold text-foreground">
              {Math.round(weather.temperature_2m)}°C
            </span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </>
        ) : (
          <Button variant="outline" size="sm" className="rounded-full" onClick={enableLocation}>
            Ativar clima
          </Button>
        )}
        {err && <span className="text-xs text-destructive">{err}</span>}
      </div>
    </div>
  );
}

function CalendarWidget() {
  const { rows } = useTable("tasks");
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dues = useMemo(
    () => new Set(rows.filter((t) => !t.completed && t.due_date).map((t) => t.due_date)),
    [rows],
  );
  const cells: (number | null)[] = [
    ...Array<null>(first.getDay()).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  return (
    <div>
      <WidgetHead
        title={now
          .toLocaleDateString("pt-BR", { month: "long" })
          .replace(/^./, (c) => c.toUpperCase())}
      />
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
          <span key={i} className="font-semibold text-muted-foreground">
            {d}
          </span>
        ))}
        {cells.map((day, idx) =>
          day == null ? (
            <span key={idx} />
          ) : (
            <span
              key={idx}
              className={cn(
                "rounded-md py-1",
                day === now.getDate() && "bg-primary font-semibold text-primary-foreground",
                dues.has(iso(new Date(now.getFullYear(), now.getMonth(), day))) &&
                  "shadow-[inset_0_-3px_0_var(--primary)]",
              )}
            >
              {day}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

function TasksWidget() {
  const { rows, loading, add, update } = useTable("tasks");
  const [title, setTitle] = useState("");
  const list = [...rows].sort((a, b) => Number(a.completed) - Number(b.completed)).slice(0, 6);

  const quickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await add({ title: title.trim() });
    if (created) setTitle("");
  };

  return (
    <div>
      <WidgetHead title="Minhas Tarefas" to="/tarefas" />
      {loading ? (
        <p className="text-xs text-muted-foreground">Carregando…</p>
      ) : list.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhuma tarefa ainda.</p>
      ) : (
        <div className="space-y-2">
          {list.map((t) => (
            <div key={t.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={t.completed}
                onCheckedChange={() => void update(t.id, { completed: !t.completed })}
                aria-label={`Concluir ${t.title}`}
              />
              <span
                className={cn("min-w-0 flex-1 truncate", t.completed && "line-through opacity-55")}
              >
                {t.title}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium",
                  `prio-${t.priority}`,
                )}
              >
                {PRIO_LABELS[t.priority] ?? t.priority}
              </span>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={(e) => void quickAdd(e)} className="mt-3 flex items-center gap-1.5">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
          placeholder="Nova tarefa rápida…"
          className="h-8 text-xs"
        />
        <Button
          type="submit"
          size="icon"
          variant="secondary"
          className="size-8 shrink-0 rounded-full"
          aria-label="Adicionar tarefa"
        >
          <Plus className="size-4" />
        </Button>
      </form>
    </div>
  );
}

function GoalsWidget() {
  const { rows } = useTable("goals");
  const list = rows.filter((g) => !g.completed).slice(0, 3);

  return (
    <div>
      <WidgetHead title="Minhas Metas" to="/metas" />
      {list.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhuma meta em andamento.</p>
      ) : (
        <div className="space-y-3">
          {list.map((g) => (
            <div key={g.id} className="flex items-center gap-2.5">
              {g.image_url && (
                <SignedImg
                  path={g.image_url}
                  alt={g.title}
                  className="size-12 shrink-0 rounded-lg object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-foreground">{g.title}</div>
                <div className="mt-1 flex items-center gap-2">
                  <Progress value={g.progress} className="h-2 flex-1" />
                  <span className="text-xs font-semibold text-foreground">{g.progress}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HabitsWidget() {
  const h = useHabits();
  const t = today();
  return (
    <div>
      <WidgetHead title="Hábitos de hoje" to="/habitos" />
      {h.rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">Cadastre um hábito para começar.</p>
      ) : (
        <div className="space-y-2">
          {h.rows.slice(0, 5).map((x) => (
            <div key={x.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={h.done(x.id, t)}
                onCheckedChange={() => void h.toggle(x.id)}
                aria-label={x.name}
              />
              <span className="min-w-0 flex-1 truncate">{x.name}</span>
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Flame className="size-3.5" />
                {h.streak(x.id)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MemoriesWidget() {
  const { rows } = useTable("memories", { order: "memory_date" });
  return (
    <div>
      <WidgetHead title="Minhas Lembranças" to="/fotos" />
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">Adicione fotos para vê-las aqui.</p>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {rows.slice(0, 4).map((m) => (
            <SignedImg
              key={m.id}
              path={m.image_url}
              alt={m.title}
              className="aspect-square w-full rounded-lg object-cover"
            />
          ))}
        </div>
      )}
    </div>
  );
}

function QuoteWidget() {
  const { rows } = useTable("favorites");
  const phrases = rows.filter((f) => f.type === "frase");
  const day = Math.floor(Date.now() / 86_400_000);
  const f = phrases.length > 0 ? phrases[day % phrases.length] : null;

  return (
    <div className="flex flex-col gap-1">
      <span className="font-display text-4xl leading-none text-primary" aria-hidden="true">
        “
      </span>
      <p className="font-display text-lg italic text-foreground">
        {f ? f.content || f.title : "Sonhe, planeje, conquiste. ♡"}
      </p>
      {!f && (
        <span className="text-xs text-muted-foreground">
          Salve frases em Favoritos para vê-las aqui.
        </span>
      )}
    </div>
  );
}

function NotesWidget({
  data,
  onData,
}: {
  data?: Record<string, unknown>;
  onData: (patch: Record<string, unknown>) => void;
}) {
  const initial = typeof data?.["text"] === "string" ? data["text"] : "";
  const [text, setText] = useState(initial);

  // Always call the latest saver: the parent hands a new one on every render.
  const latest = useRef({ text, initial, onData });
  latest.current = { text, initial, onData };
  const flush = useCallback(() => {
    const now = latest.current;
    if (now.text !== now.initial) now.onData({ text: now.text });
  }, []);

  useEffect(() => {
    if (text === initial) return;
    const id = setTimeout(flush, 800);
    return () => clearTimeout(id);
  }, [text, initial, flush]);

  // Leaving the page before the pause ends must not lose what was typed.
  useEffect(() => flush, [flush]);

  return (
    <div>
      <WidgetHead title="Anotações" />
      <Textarea
        rows={5}
        maxLength={2000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={flush}
        placeholder="Escreva aqui… (salva sozinho)"
        className="font-display resize-none text-sm"
      />
    </div>
  );
}

function MusicWidget({
  data,
  onData,
}: {
  data?: Record<string, unknown>;
  onData: (patch: Record<string, unknown>) => void;
}) {
  const [text, setText] = useState("");
  const [hits, setHits] = useState<SongHit[] | null>(null);
  const { track, play, stop } = useMusic();
  const search = useServerFn(searchSongs);
  const find = useMutation({ mutationFn: (query: string) => search({ data: { query } }) });

  const savedUrl = typeof data?.["url"] === "string" ? data["url"] : "";
  const savedTitle = typeof data?.["title"] === "string" ? data["title"] : "";
  const hasSaved = savedUrl !== "" && toEmbedUrl(savedUrl) !== null;
  const playingSaved = track?.url === savedUrl && hasSaved;

  const choose = (url: string, title: string) => {
    if (!play(url, title)) return;
    onData({ url, title });
    setText("");
    setHits(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (toEmbedUrl(value)) {
      choose(value, "");
      return;
    }
    if (value.length < 2) {
      toast.error("Digite o nome da música.");
      return;
    }
    try {
      const res = await find.mutateAsync(value.slice(0, 120));
      if (res.error) toast.error("Não consegui buscar no YouTube agora. Tente de novo.");
      setHits(res.error ? null : res.songs);
    } catch {
      toast.error("Não consegui buscar no YouTube agora. Tente de novo.");
    }
  };

  return (
    <div className="space-y-2.5">
      <WidgetHead title="Minha música" icon={<Music className="size-4 text-primary" />} />
      {hasSaved && (
        <div className="flex items-center gap-2 rounded-xl border bg-secondary/40 px-2.5 py-2">
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">
            {savedTitle || "Minha playlist"}
          </span>
          <Button
            size="sm"
            variant={playingSaved ? "outline" : "default"}
            className="shrink-0 rounded-full"
            onClick={() => (playingSaved ? stop() : play(savedUrl, savedTitle))}
          >
            {playingSaved ? (
              <>
                <Square className="mr-1.5 size-3.5" />
                Parar
              </>
            ) : (
              <>
                <Play className="mr-1.5 size-3.5" />
                Tocar
              </>
            )}
          </Button>
        </div>
      )}
      <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-1.5">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder="Nome da música ou link"
          aria-label="Nome da música ou link"
          className="h-8 text-xs"
        />
        <Button
          type="submit"
          size="icon"
          variant="secondary"
          className="size-8 shrink-0 rounded-full"
          disabled={find.isPending}
          aria-label="Buscar música"
        >
          <Search className="size-4" />
        </Button>
      </form>
      {find.isPending && <p className="text-xs text-muted-foreground">Buscando…</p>}
      {!find.isPending && hits && hits.length === 0 && (
        <p className="text-xs text-muted-foreground">Nenhuma música encontrada.</p>
      )}
      {!find.isPending && hits && hits.length > 0 && (
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => choose(youtubeWatchUrl(h.id), h.title)}
                className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-secondary"
              >
                <img
                  src={`https://i.ytimg.com/vi/${h.id}/default.jpg`}
                  alt=""
                  loading="lazy"
                  className="h-9 w-12 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-foreground">
                    {h.title}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {[h.channel, h.duration].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StickerWidget({
  data,
  onData,
}: {
  data?: Record<string, unknown>;
  onData: (patch: Record<string, unknown>) => void;
}) {
  const { user } = useAuth();
  const { cfg } = useCustomization();
  const path = typeof data?.["path"] === "string" ? data["path"] : "";
  const stickers = cfg.layout_config.customStickers;

  const handleUpload = async (file?: File) => {
    if (!file || !user) return;
    try {
      const uploaded = await uploadImage(user.id, file, "figurinhas");
      onData({ path: uploaded });
      toast.success("Figurinha atualizada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar figurinha.");
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5 text-center">
      {path ? (
        <SignedImg path={path} alt="Figurinha" className="max-h-36 max-w-full object-contain" />
      ) : (
        <p className="text-xs text-muted-foreground">Envie ou escolha uma figurinha</p>
      )}
      {stickers.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {stickers.slice(0, 6).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onData({ path: st.path })}
              title={st.label}
              className="size-9 overflow-hidden rounded-lg border bg-secondary/40 p-0.5 hover:border-primary"
            >
              <SignedImg path={st.path} alt={st.label} className="size-full object-contain" />
            </button>
          ))}
        </div>
      )}
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-secondary">
        <ImagePlus className="size-3.5" />
        {path ? "Trocar imagem" : "Escolher imagem"}
        <input
          type="file"
          hidden
          accept="image/png,image/webp,image/gif,image/jpeg"
          onChange={(e) => {
            void handleUpload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}

function PersonalizeWidget() {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="font-display text-base font-semibold text-foreground">
        Seu Espaço, do seu jeito ♡
      </span>
      <p className="text-xs text-muted-foreground">
        Troque cores, fontes, temas e figurinhas e deixe seu cantinho com a sua cara.
      </p>
      <Button asChild size="sm" className="mt-1 rounded-full">
        <Link to="/personalizar">
          <Palette className="mr-1.5 size-3.5" />
          Explorar opções
        </Link>
      </Button>
    </div>
  );
}

export function WidgetRenderer({
  widget,
  onData,
}: {
  widget: WidgetItem;
  onData: (id: string, data: Record<string, unknown>) => void;
}) {
  const updateData = (patch: Record<string, unknown>) =>
    onData(widget.id, { ...(widget.data ?? {}), ...patch });

  switch (widget.type) {
    case "weather":
      return <WeatherWidget data={widget.data ?? {}} onData={updateData} />;
    case "calendar":
      return <CalendarWidget />;
    case "tasks":
      return <TasksWidget />;
    case "goals":
      return <GoalsWidget />;
    case "habits":
      return <HabitsWidget />;
    case "memories":
      return <MemoriesWidget />;
    case "quote":
      return <QuoteWidget />;
    case "notes":
      return <NotesWidget data={widget.data ?? {}} onData={updateData} />;
    case "music":
      return <MusicWidget data={widget.data ?? {}} onData={updateData} />;
    case "sticker":
      return <StickerWidget data={widget.data ?? {}} onData={updateData} />;
    case "personalize":
      return <PersonalizeWidget />;
    default:
      return <p className="text-xs text-muted-foreground">Widget desconhecido</p>;
  }
}
