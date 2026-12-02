import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { CheckSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { useTable } from "@/lib/data";
import { fmtDate, today } from "@/lib/dates";
import { PRIO_LABELS } from "@/components/Widgets";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Task = Database["public"]["Tables"]["tasks"]["Row"];
const RANK: Record<string, number> = { alta: 0, media: 1, baixa: 2 };
const CATEGORIES = ["Casa", "Estudos", "Trabalho", "Saúde", "Pessoal", "Outros"] as const;
const NONE = "__none__";

const searchSchema = z.object({ novo: z.string().optional() });

export const Route = createFileRoute("/_protected/tarefas")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Tarefas — Meu Cantinho" },
      { name: "description", content: "Organize suas tarefas e rotina no Meu Cantinho." },
      { property: "og:title", content: "Tarefas — Meu Cantinho" },
      { property: "og:description", content: "Organize suas tarefas e rotina no Meu Cantinho." },
    ],
  }),
  component: TasksPage,
});

function TaskForm({
  initial,
  onSave,
  onClose,
}: {
  initial: Partial<Task>;
  onSave: (vals: Record<string, unknown>) => Promise<Task | null>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial.title ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [category, setCategory] = useState(initial.category ?? NONE);
  const [priority, setPriority] = useState(initial.priority ?? "media");
  const [dueDate, setDueDate] = useState(initial.due_date ?? "");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Dê um título para a tarefa.");
      return;
    }
    setBusy(true);
    const ok = await onSave({
      title: title.trim(),
      description: description.trim() || null,
      category: category === NONE ? null : category,
      priority,
      due_date: dueDate || null,
    });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="task-title">Título</Label>
        <Input
          id="task-title"
          autoFocus
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="task-desc">Descrição</Label>
        <Textarea
          id="task-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Categoria</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Sem categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Sem categoria</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Prioridade</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRIO_LABELS).map(([k, l]) => (
                <SelectItem key={k} value={k}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="task-due">Data</Label>
        <Input
          id="task-due"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" className="rounded-full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </form>
  );
}

function TasksPage() {
  const { novo } = Route.useSearch();
  const navigate = useNavigate();
  const { rows, loading, add, update, remove } = useTable("tasks");
  const { confirm, dialog } = useConfirmDialog();
  const [editing, setEditing] = useState<Partial<Task> | null>(novo ? {} : null);
  const [filter, setFilter] = useState<"pendentes" | "concluidas" | "todas">("pendentes");
  const [category, setCategory] = useState(NONE);

  const closeModal = () => {
    setEditing(null);
    if (novo) void navigate({ to: "/tarefas", search: {}, replace: true });
  };

  const list = useMemo(
    () =>
      rows
        .filter((t) =>
          filter === "pendentes" ? !t.completed : filter === "concluidas" ? t.completed : true,
        )
        .filter((t) => category === NONE || t.category === category)
        .sort(
          (a, b) =>
            Number(a.completed) - Number(b.completed) ||
            (RANK[a.priority] ?? 1) - (RANK[b.priority] ?? 1) ||
            (a.due_date || "9999").localeCompare(b.due_date || "9999"),
        ),
    [rows, filter, category],
  );

  const pending = rows.filter((t) => !t.completed).length;
  const todayIso = today();

  const handleDelete = async (task: Task) => {
    if (await confirm(`Excluir a tarefa “${task.title}”?`)) {
      if (await remove(task.id)) toast.success("Tarefa excluída.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Tarefas e rotina"
        subtitle={`${pending} pendente${pending === 1 ? "" : "s"}`}
      >
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Nova tarefa
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(
          [
            ["pendentes", "Pendentes"],
            ["concluidas", "Concluídas"],
            ["todas", "Todas"],
          ] as const
        ).map(([k, label]) => (
          <Button
            key={k}
            variant={filter === k ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setFilter(k)}
          >
            {label}
          </Button>
        ))}
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9 w-48 rounded-full" aria-label="Filtrar por categoria">
            <SelectValue placeholder="Todas as categorias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Todas as categorias</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <PageLoading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="size-6" />}
          text={
            filter === "pendentes"
              ? "Nenhuma tarefa pendente. Que leveza ♡"
              : "Nada por aqui ainda."
          }
        />
      ) : (
        <div className="cantinho-card divide-y border bg-card">
          {list.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-4 py-3">
              <Checkbox
                checked={t.completed}
                onCheckedChange={() => void update(t.id, { completed: !t.completed })}
                aria-label={`Concluir ${t.title}`}
              />
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "font-medium text-foreground",
                    t.completed && "line-through opacity-55",
                  )}
                >
                  {t.title}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {t.category && <span>{t.category}</span>}
                  {t.due_date && (
                    <span className={cn(!t.completed && t.due_date < todayIso && "text-destructive font-medium")}>
                      📅 {fmtDate(t.due_date)}
                    </span>
                  )}
                  {t.description && <span className="truncate">{t.description}</span>}
                </div>
              </div>
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", `prio-${t.priority}`)}>
                {PRIO_LABELS[t.priority] ?? t.priority}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full"
                onClick={() => setEditing(t)}
                aria-label="Editar tarefa"
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-muted-foreground hover:text-destructive"
                onClick={() => void handleDelete(t)}
                aria-label="Excluir tarefa"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing?.id ? "Editar tarefa" : "Nova tarefa"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <TaskForm
              initial={editing}
              onClose={closeModal}
              onSave={(vals) => (editing.id ? update(editing.id, vals) : add(vals))}
            />
          )}
        </DialogContent>
      </Dialog>
      {dialog}
    </div>
  );
}