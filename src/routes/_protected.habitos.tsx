import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { useHabits } from "@/lib/data";
import { addDays, formatMonthYear, iso, today } from "@/lib/dates";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Habit = Database["public"]["Tables"]["habits"]["Row"];

export const Route = createFileRoute("/_protected/habitos")({
  head: () => ({
    meta: [
      { title: "Hábitos — Meu Cantinho" },
      { name: "description", content: "Acompanhe seus hábitos diários no Meu Cantinho." },
      { property: "og:title", content: "Hábitos — Meu Cantinho" },
      { property: "og:description", content: "Acompanhe seus hábitos diários no Meu Cantinho." },
    ],
  }),
  component: HabitsPage,
});

function HabitForm({
  initial,
  onSave,
  onClose,
}: {
  initial: Partial<Habit>;
  onSave: (vals: Record<string, unknown>) => Promise<Habit | null>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial.name ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Dê um nome ao hábito.");
      return;
    }
    setBusy(true);
    const ok = await onSave({ name: name.trim(), description: description.trim() || null });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="habit-name">Nome</Label>
        <Input
          id="habit-name"
          autoFocus
          maxLength={80}
          placeholder="Leitura, hidratação, estudos…"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="habit-desc">Descrição</Label>
        <Textarea
          id="habit-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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

function MonthlyHistoryDialog({
  habit,
  doneDates,
  streakCount,
  onToggle,
  onClose,
}: {
  habit: Habit;
  doneDates: Set<string>;
  streakCount: number;
  onToggle: (date: string) => void;
  onClose: () => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const todayIso = today();

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  let completedInMonth = 0;
  for (const d of doneDates) {
    if (d.startsWith(monthPrefix)) completedInMonth++;
  }

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{habit.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <Flame className="size-4" /> {streakCount} dia{streakCount === 1 ? "" : "s"} seguidos
            </span>
            <span className="text-xs text-muted-foreground">
              {completedInMonth} de {totalDays} dias neste mês
            </span>
          </div>

          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full"
              onClick={prevMonth}
              aria-label="Mês anterior"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="font-display text-base font-medium capitalize">
              {formatMonthYear(year, month)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full"
              onClick={nextMonth}
              aria-label="Próximo mês"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <span key={d} className="font-medium text-muted-foreground">
                {d}
              </span>
            ))}
            {cells.map((day, idx) => {
              if (day == null) return <span key={idx} />;
              const dateStr = iso(new Date(year, month, day));
              const isDone = doneDates.has(dateStr);
              const isToday = dateStr === todayIso;
              const isFuture = dateStr > todayIso;
              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isFuture}
                  onClick={() => onToggle(dateStr)}
                  aria-label={`${day} de ${formatMonthYear(year, month)}${isDone ? " (concluído)" : ""}`}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-lg text-xs font-medium transition-colors",
                    isDone
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/60 text-foreground hover:bg-secondary",
                    isToday && "ring-2 ring-foreground ring-offset-1 ring-offset-card",
                    isFuture && "cursor-not-allowed opacity-35",
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Toque em qualquer dia até hoje para marcar ou desmarcar.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function HabitsPage() {
  const h = useHabits();
  const { confirm, dialog } = useConfirmDialog();
  const [editing, setEditing] = useState<Partial<Habit> | null>(null);
  const [calendarHabit, setCalendarHabit] = useState<Habit | null>(null);

  const days = useMemo(
    () => Array.from({ length: 21 }, (_, i) => iso(addDays(new Date(), i - 20))),
    [],
  );
  const todayIso = today();

  const handleDelete = async (habit: Habit) => {
    if (await confirm(`Excluir o hábito “${habit.name}” e todo o histórico dele?`)) {
      if (await h.remove(habit.id)) toast.success("Hábito excluído.");
    }
  };

  return (
    <div>
      <PageHeader title="Hábitos" subtitle="Pequenos passos, todos os dias.">
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Novo hábito
        </Button>
      </PageHeader>

      {h.loading ? (
        <PageLoading />
      ) : h.rows.length === 0 ? (
        <EmptyState
          icon={<Repeat className="size-6" />}
          text="Cadastre seu primeiro hábito e acompanhe a sequência de dias e o histórico mensal."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {h.rows.map((x) => {
            const s = h.streak(x.id);
            const doneToday = h.done(x.id, todayIso);
            return (
              <Card key={x.id} className="cantinho-card border bg-card">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-foreground">
                        {x.name}
                      </h3>
                      {x.description && (
                        <p className="text-xs text-muted-foreground">{x.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full"
                        onClick={() => setCalendarHabit(x)}
                        aria-label={`Abrir calendário mensal de ${x.name}`}
                        title="Histórico mensal"
                      >
                        <CalendarDays className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full"
                        onClick={() => setEditing(x)}
                        aria-label="Editar hábito"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full text-muted-foreground hover:text-destructive"
                        onClick={() => void handleDelete(x)}
                        aria-label="Excluir hábito"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <Flame className="size-4" /> {s} dia{s === 1 ? "" : "s"} seguidos
                    </span>
                    <span className="text-xs text-muted-foreground">{h.total(x.id)} no total</span>
                  </div>

                  <div
                    className="grid grid-cols-7 gap-1 sm:grid-cols-21"
                    aria-label="Últimos 21 dias"
                  >
                    {days.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => void h.toggle(x.id, d)}
                        title={new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR")}
                        aria-label={`Marcar ${d}`}
                        className={cn(
                          "aspect-square rounded-[4px] transition-colors",
                          h.done(x.id, d) ? "bg-primary" : "bg-secondary",
                          d === todayIso && "ring-2 ring-foreground ring-offset-1 ring-offset-card",
                        )}
                      />
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant={doneToday ? "outline" : "default"}
                      className="flex-1 rounded-full"
                      onClick={() => void h.toggle(x.id, todayIso)}
                    >
                      {doneToday ? (
                        <>
                          <Check className="mr-1.5 size-4" /> Feito hoje
                        </>
                      ) : (
                        "Marcar hoje"
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full"
                      onClick={() => setCalendarHabit(x)}
                      aria-label="Ver calendário mensal"
                    >
                      <CalendarDays className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing?.id ? "Editar hábito" : "Novo hábito"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <HabitForm
              initial={editing}
              onClose={() => setEditing(null)}
              onSave={(vals) => (editing.id ? h.update(editing.id, vals) : h.add(vals))}
            />
          )}
        </DialogContent>
      </Dialog>

      {calendarHabit && (
        <MonthlyHistoryDialog
          habit={calendarHabit}
          doneDates={h.datesFor(calendarHabit.id)}
          streakCount={h.streak(calendarHabit.id)}
          onToggle={(date) => void h.toggle(calendarHabit.id, date)}
          onClose={() => setCalendarHabit(null)}
        />
      )}
      {dialog}
    </div>
  );
}