import { useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GripVertical,
  Maximize2,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  useCustomization,
  type WidgetItem,
  type WidgetSize,
  type WidgetType,
} from "@/context/CustomizationContext";
import { WIDGET_TYPES, WidgetRenderer } from "@/components/Widgets";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_protected/")({
  head: () => ({
    meta: [
      { title: "Início — Meu Cantinho" },
      { name: "description", content: "Seu espaço inicial com widgets personalizáveis." },
      { property: "og:title", content: "Início — Meu Cantinho" },
      { property: "og:description", content: "Seu espaço inicial com widgets personalizáveis." },
    ],
  }),
  component: HomePage,
});

const QUOTES = [
  "Que seu dia seja leve e cheio de boas coisas! ♡",
  "Um passo de cada vez ainda é caminhar.",
  "Hoje é um bom dia para começar de novo.",
  "Cuide de você com carinho.",
  "Pequenos hábitos, grandes mudanças.",
  "Você está fazendo o seu melhor, e isso basta.",
];

const SIZES: WidgetSize[] = ["sm", "md", "lg"];
const SIZE_LABEL: Record<WidgetSize, string> = { sm: "Pequeno", md: "Médio", lg: "Grande" };

const SIZE_CLASS: Record<WidgetSize, string> = {
  sm: "col-span-1",
  md: "col-span-1 md:col-span-2",
  lg: "col-span-1 md:col-span-2 lg:col-span-3",
};

function HomePage() {
  const { profile } = useAuth();
  const { cfg, updateWidgets, status } = useCustomization();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const touchDragRef = useRef<string | null>(null);

  const widgets = cfg.layout_config.widgets;

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const quote = QUOTES[Math.floor(Date.now() / 86_400_000) % QUOTES.length] ?? QUOTES[0];
  const firstName = (profile?.name || "").trim().split(" ")[0] || "você";

  const reorder = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    updateWidgets((ws) => {
      const fromIdx = ws.findIndex((w) => w.id === fromId);
      const toIdx = ws.findIndex((w) => w.id === toId);
      if (fromIdx < 0 || toIdx < 0) return ws;
      const next = [...ws];
      const [moved] = next.splice(fromIdx, 1);
      if (!moved) return ws;
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const moveBy = (id: string, dir: -1 | 1) => {
    updateWidgets((ws) => {
      const i = ws.findIndex((w) => w.id === id);
      const a = ws[i];
      const b = ws[i + dir];
      if (i < 0 || !a || !b) return ws;
      const next = [...ws];
      next[i] = b;
      next[i + dir] = a;
      return next;
    });
  };

  const resize = (id: string) =>
    updateWidgets((ws) =>
      ws.map((w) =>
        w.id === id ? { ...w, size: SIZES[(SIZES.indexOf(w.size) + 1) % SIZES.length] ?? "sm" } : w,
      ),
    );

  const updateWidgetData = (id: string, data: Record<string, unknown>) =>
    updateWidgets((ws) => ws.map((w) => (w.id === id ? { ...w, data } : w)));

  const addWidget = (type: WidgetType) => {
    const size: WidgetSize = type === "memories" ? "md" : "sm";
    updateWidgets((ws) => [...ws, { id: crypto.randomUUID(), type, size }]);
    setAdding(false);
  };

  const handleTouchStart = (id: string, e: React.PointerEvent) => {
    if (!editing || e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    touchDragRef.current = id;
    setDragId(id);
    setOverId(id);
  };

  const handleTouchMove = (e: React.PointerEvent) => {
    if (!touchDragRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const card = el?.closest<HTMLElement>("[data-widget-id]");
    const targetId = card?.dataset["widgetId"] ?? null;
    if (targetId && targetId !== overId) {
      setOverId(targetId);
    }
  };

  const handleTouchEnd = () => {
    if (touchDragRef.current && overId && touchDragRef.current !== overId) {
      reorder(touchDragRef.current, overId);
    }
    touchDragRef.current = null;
    setDragId(null);
    setOverId(null);
  };

  return (
    <div>
      <section className="mb-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground md:text-4xl">
            {hello}, {firstName}! ♡
          </h1>
          <p className="font-display mt-1 text-base italic text-muted-foreground">{quote}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full bg-card/90 shadow-xs"
            onClick={() => void navigate({ to: "/diario", search: { novo: "1" } })}
          >
            <Plus className="mr-1 size-4" /> Nova Nota
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full bg-card/90 shadow-xs"
            onClick={() => void navigate({ to: "/tarefas", search: { novo: "1" } })}
          >
            <Plus className="mr-1 size-4" /> Nova Tarefa
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full bg-card/90 shadow-xs"
            onClick={() => void navigate({ to: "/metas", search: { novo: "1" } })}
          >
            <Plus className="mr-1 size-4" /> Nova Meta
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full bg-card/90 shadow-xs"
            onClick={() => void navigate({ to: "/fotos", search: { novo: "1" } })}
          >
            <Plus className="mr-1 size-4" /> Adicionar Foto
          </Button>
        </div>
      </section>

      <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {status === "saving"
            ? "Salvando layout…"
            : status === "saved"
              ? "Layout salvo ✓"
              : status === "error"
                ? "Erro ao salvar o layout"
                : editing
                  ? "Arraste os cartões (ou toque no ícone de arrastar no celular) para reorganizar."
                  : ""}
        </span>
        <div className="flex items-center gap-2">
          {editing && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setAdding(true)}
            >
              <Plus className="mr-1 size-3.5" /> Adicionar widget
            </Button>
          )}
          <Button
            variant={editing ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? (
              <>
                <Check className="mr-1 size-3.5" /> Concluir
              </>
            ) : (
              <>
                <SlidersHorizontal className="mr-1 size-3.5" /> Editar página
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        {widgets.map((w) => (
          <div
            key={w.id}
            data-widget-id={w.id}
            draggable={editing}
            onDragStart={() => setDragId(w.id)}
            onDragOver={(e) => {
              if (!editing) return;
              e.preventDefault();
              if (overId !== w.id) setOverId(w.id);
            }}
            onDrop={() => {
              if (editing && dragId) reorder(dragId, w.id);
              setDragId(null);
              setOverId(null);
            }}
            onDragEnd={() => {
              setDragId(null);
              setOverId(null);
            }}
            className={cn(
              "cantinho-card relative min-h-[130px] border bg-card p-4 transition-all",
              SIZE_CLASS[w.size],
              editing && "cursor-grab outline-2 outline-dashed outline-primary outline-offset-2",
              dragId === w.id && "opacity-45 scale-[0.98]",
              overId === w.id && dragId && dragId !== w.id && "ring-2 ring-primary",
            )}
          >
            {editing && (
              <div className="absolute -top-3.5 right-2.5 z-10 flex items-center gap-0.5 rounded-full border bg-card px-1.5 py-0.5 shadow-sm">
                <button
                  type="button"
                  onPointerDown={(e) => handleTouchStart(w.id, e)}
                  onPointerMove={handleTouchMove}
                  onPointerUp={handleTouchEnd}
                  onPointerCancel={handleTouchEnd}
                  aria-label="Arrastar widget"
                  className="touch-none rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  title="Arrastar"
                >
                  <GripVertical className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBy(w.id, -1)}
                  aria-label="Mover para trás"
                  className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <ArrowLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBy(w.id, 1)}
                  aria-label="Mover para frente"
                  className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <ArrowRight className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => resize(w.id)}
                  aria-label="Redimensionar widget"
                  title={`Tamanho: ${SIZE_LABEL[w.size]}`}
                  className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <Maximize2 className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateWidgets((ws) => ws.filter((x) => x.id !== w.id))}
                  aria-label="Remover widget"
                  className="rounded-full p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
            <WidgetRenderer widget={w} onData={updateWidgetData} />
          </div>
        ))}

        {widgets.length === 0 && (
          <div className="cantinho-card col-span-full border bg-card p-10 text-center text-sm text-muted-foreground">
            Sua página está vazia. Toque em “Editar página” e adicione widgets.
          </div>
        )}
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Adicionar widget</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-2">
            {(Object.entries(WIDGET_TYPES) as [WidgetType, string][]).map(([type, label]) => (
              <Button
                key={type}
                variant="outline"
                className="justify-start rounded-xl"
                onClick={() => addWidget(type)}
              >
                <Plus className="mr-1.5 size-3.5 text-primary" />
                {label}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
