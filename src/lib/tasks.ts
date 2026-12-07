export const PRIO_LABELS: Record<string, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const PRIO_RANK: Record<string, number> = { alta: 0, media: 1, baixa: 2 };

interface SortableTask {
  completed: boolean;
  priority: string;
  due_date: string | null;
}

/** Pending first, then by priority, then by closest date (tasks without a date last). */
export function compareTasks(a: SortableTask, b: SortableTask): number {
  return (
    Number(a.completed) - Number(b.completed) ||
    (PRIO_RANK[a.priority] ?? 1) - (PRIO_RANK[b.priority] ?? 1) ||
    (a.due_date || "9999").localeCompare(b.due_date || "9999")
  );
}

/** A task is late when it is still open and its date is before today (YYYY-MM-DD). */
export function isOverdue(
  task: Pick<SortableTask, "completed" | "due_date">,
  todayIso: string,
): boolean {
  return !task.completed && Boolean(task.due_date) && (task.due_date ?? "") < todayIso;
}
