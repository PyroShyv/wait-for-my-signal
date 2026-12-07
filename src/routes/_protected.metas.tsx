import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCircle2, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { useTable } from "@/lib/data";
import { fmtDate } from "@/lib/dates";
import { removeFiles, uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";

type Goal = Database["public"]["Tables"]["goals"]["Row"];

const searchSchema = z.object({ novo: z.string().optional() });

export const Route = createFileRoute("/_protected/metas")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Metas — Meu Cantinho" },
      { name: "description", content: "Acompanhe suas metas e sonhos no Meu Cantinho." },
      { property: "og:title", content: "Metas — Meu Cantinho" },
      { property: "og:description", content: "Acompanhe suas metas e sonhos no Meu Cantinho." },
    ],
  }),
  component: GoalsPage,
});

function GoalForm({
  initial,
  onSave,
  onClose,
}: {
  initial: Partial<Goal>;
  onSave: (vals: Record<string, unknown>) => Promise<Goal | null>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [title, setTitle] = useState(initial.title ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [deadline, setDeadline] = useState(initial.deadline ?? "");
  const [progress, setProgress] = useState(initial.progress ?? 0);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Dê um título para a meta.");
      return;
    }
    setBusy(true);
    try {
      let imageUrl = initial.image_url ?? null;
      if (file && user) {
        imageUrl = await uploadImage(user.id, file, "metas");
      }
      const clamped = Math.min(100, Math.max(0, Math.round(progress)));
      const ok = await onSave({
        title: title.trim(),
        description: description.trim() || null,
        deadline: deadline || null,
        progress: clamped,
        image_url: imageUrl,
        completed: clamped === 100,
      });
      if (ok) {
        // Only now is the old image safe to throw away.
        if (initial.image_url && initial.image_url !== imageUrl)
          void removeFiles(initial.image_url);
        onClose();
      } else if (imageUrl !== (initial.image_url ?? null)) {
        void removeFiles(imageUrl);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar meta.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="goal-title">Título</Label>
        <Input
          id="goal-title"
          autoFocus
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-desc">Descrição</Label>
        <Textarea
          id="goal-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="goal-deadline">Prazo</Label>
          <Input
            id="goal-deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Progresso: {progress}%</Label>
          <Slider
            min={0}
            max={100}
            step={1}
            value={[progress]}
            onValueChange={(vals) => setProgress(vals[0] ?? 0)}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-img">Imagem de referência</Label>
        <Input
          id="goal-img"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <p className="text-xs text-muted-foreground">JPG, PNG, WEBP ou GIF até 5 MB</p>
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

/** Slider that follows the finger at once and saves only when it is released. */
function GoalProgress({ goal, onCommit }: { goal: Goal; onCommit: (value: number) => void }) {
  const [value, setValue] = useState(goal.progress);

  useEffect(() => {
    setValue(goal.progress);
  }, [goal.progress]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Progress value={value} className="h-2 flex-1" />
        <span className="text-xs font-semibold">{value}%</span>
      </div>
      <Slider
        min={0}
        max={100}
        step={1}
        value={[value]}
        aria-label={`Progresso de ${goal.title}`}
        onValueChange={(vals) => setValue(vals[0] ?? 0)}
        onValueCommit={(vals) => onCommit(vals[0] ?? 0)}
      />
    </div>
  );
}

function GoalsPage() {
  const { novo } = Route.useSearch();
  const navigate = useNavigate();
  const { rows, loading, add, update, remove } = useTable("goals");
  const { confirm, dialog } = useConfirmDialog();
  const [editing, setEditing] = useState<Partial<Goal> | null>(novo ? {} : null);
  const [tab, setTab] = useState<"andamento" | "concluidas">("andamento");

  const closeModal = () => {
    setEditing(null);
    if (novo) void navigate({ to: "/metas", search: {}, replace: true });
  };

  const list = rows.filter((g) => (tab === "andamento" ? !g.completed : g.completed));

  const handleDelete = async (goal: Goal) => {
    if (await confirm(`Excluir a meta “${goal.title}”?`)) {
      if (await remove(goal.id)) {
        await removeFiles(goal.image_url);
        toast.success("Meta excluída.");
      }
    }
  };

  const toggleComplete = (g: Goal) => {
    void update(g.id, {
      completed: !g.completed,
      progress: !g.completed ? 100 : Math.min(g.progress, 99),
    });
  };

  return (
    <div>
      <PageHeader title="Metas e sonhos" subtitle="Acompanhe o que importa pra você.">
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Nova meta
        </Button>
      </PageHeader>

      <div className="mb-5 flex gap-2">
        <Button
          variant={tab === "andamento" ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => setTab("andamento")}
        >
          Em andamento
        </Button>
        <Button
          variant={tab === "concluidas" ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => setTab("concluidas")}
        >
          Concluídas
        </Button>
      </div>

      {loading ? (
        <PageLoading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Target className="size-6" />}
          text={
            tab === "andamento"
              ? "Sem metas em andamento. Sonhe alto ✨"
              : "Nenhuma meta concluída ainda."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((g) => (
            <Card key={g.id} className="cantinho-card overflow-hidden border bg-card">
              {g.image_url && (
                <SignedImg path={g.image_url} alt={g.title} className="h-40 w-full object-cover" />
              )}
              <CardContent className="space-y-3 p-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{g.title}</h3>
                  {g.description && (
                    <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                      {g.description}
                    </p>
                  )}
                </div>
                <GoalProgress
                  goal={g}
                  onCommit={(val) => void update(g.id, { progress: val, completed: val === 100 })}
                />
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground">
                    {g.deadline ? `Prazo: ${fmtDate(g.deadline)}` : "Sem prazo"}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full"
                      onClick={() => toggleComplete(g)}
                      aria-label={g.completed ? "Reabrir meta" : "Concluir meta"}
                      title={g.completed ? "Reabrir" : "Concluir"}
                    >
                      <CheckCircle2 className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full"
                      onClick={() => setEditing(g)}
                      aria-label="Editar meta"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full text-muted-foreground hover:text-destructive"
                      onClick={() => void handleDelete(g)}
                      aria-label="Excluir meta"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing?.id ? "Editar meta" : "Nova meta"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <GoalForm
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
