import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { addDays, iso, today } from "@/lib/dates";
import { computeStreak, groupDatesByHabit } from "@/lib/habits";

type PublicTables = Database["public"]["Tables"];
type TableName = keyof PublicTables;
type RowOf<T extends TableName> = PublicTables[T]["Row"];
type HabitLog = RowOf<"habit_logs">;

const STALE_MS = 30_000;
const EMPTY: never[] = [];
const NO_DATES: ReadonlySet<string> = new Set<string>();

export function friendlyError(msg?: string): string {
  if (!msg) return "Algo deu errado. Tente novamente.";
  if (/failed to fetch|network|load failed/i.test(msg)) {
    return "Sem conexão com o servidor. Verifique sua internet e tente de novo.";
  }
  return msg;
}

/** Shows a loading failure once, however many parts of the screen read the same data. */
function useLoadErrorToast(scope: string, error: Error | null) {
  useEffect(() => {
    if (error) toast.error(`Erro ao carregar: ${error.message}`, { id: `load-${scope}` });
  }, [scope, error]);
}

/**
 * The signed-in user's rows of one table, shared by every screen and widget that
 * reads it: a change made in one place shows up in all the others.
 */
export function useTable<T extends TableName>(
  table: T,
  { order = "created_at", asc = false }: { order?: string; asc?: boolean } = {},
) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [table, "rows", userId, order, asc],
    enabled: Boolean(userId),
    staleTime: STALE_MS,
    queryFn: async () => {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order(order, { ascending: asc });
      if (error) throw new Error(friendlyError(error.message));
      return (data ?? []) as unknown as RowOf<T>[];
    },
  });
  useLoadErrorToast(table, query.error);

  const reload = useCallback(
    () => queryClient.invalidateQueries({ queryKey: [table] }),
    [queryClient, table],
  );

  const patchRows = useCallback(
    (fn: (rows: RowOf<T>[]) => RowOf<T>[]) => {
      queryClient.setQueriesData<RowOf<T>[]>({ queryKey: [table, "rows"] }, (rows) =>
        rows ? fn(rows) : rows,
      );
    },
    [queryClient, table],
  );

  const add = useCallback(
    async (values: Record<string, unknown>): Promise<RowOf<T> | null> => {
      if (!userId) return null;
      const payload = { ...values, user_id: userId } as never;
      const { data, error } = await supabase.from(table).insert(payload).select().single();
      if (error) {
        toast.error(`Não foi possível salvar: ${friendlyError(error.message)}`);
        return null;
      }
      await reload();
      return data as unknown as RowOf<T>;
    },
    [table, userId, reload],
  );

  const update = useCallback(
    async (id: string, values: Record<string, unknown>): Promise<RowOf<T> | null> => {
      const { data, error } = await supabase
        .from(table)
        .update(values as never)
        .eq("id" as never, id)
        .select()
        .single();
      if (error) {
        toast.error(`Não foi possível atualizar: ${friendlyError(error.message)}`);
        return null;
      }
      const updated = data as unknown as RowOf<T>;
      patchRows((rows) => rows.map((x) => ((x as { id: string }).id === id ? updated : x)));
      void reload();
      return updated;
    },
    [table, patchRows, reload],
  );

  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("id" as never, id);
      if (error) {
        toast.error(`Não foi possível excluir: ${friendlyError(error.message)}`);
        return false;
      }
      patchRows((rows) => rows.filter((x) => (x as { id: string }).id !== id));
      void reload();
      return true;
    },
    [table, patchRows, reload],
  );

  return {
    rows: query.data ?? (EMPTY as RowOf<T>[]),
    loading: Boolean(userId) && query.isPending,
    add,
    update,
    remove,
    reload,
  };
}

/** Open tasks due today or earlier, for the bell in the header. */
export function useDueTasks() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const day = today();
  const query = useQuery({
    queryKey: ["tasks", "due", userId, day],
    enabled: Boolean(userId),
    staleTime: STALE_MS,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("id,title,due_date")
        .eq("completed", false)
        .not("due_date", "is", null)
        .lte("due_date", day)
        .order("due_date")
        .limit(8);
      if (error) throw new Error(friendlyError(error.message));
      return data ?? [];
    },
  });
  return query.data ?? EMPTY;
}

export function useHabits() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const habits = useTable("habits", { order: "created_at", asc: true });
  const since = iso(addDays(new Date(), -400));
  const logsKey = useMemo(() => ["habit_logs", "rows", userId, since], [userId, since]);
  const inFlight = useRef(new Set<string>());

  const logsQuery = useQuery({
    queryKey: logsKey,
    enabled: Boolean(userId),
    staleTime: STALE_MS,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("habit_logs")
        .select("*")
        .gte("completed_at", since);
      if (error) throw new Error(friendlyError(error.message));
      return data ?? [];
    },
  });
  useLoadErrorToast("habit_logs", logsQuery.error);

  const byHabit = useMemo(() => groupDatesByHabit(logsQuery.data ?? EMPTY), [logsQuery.data]);

  const datesFor = useCallback(
    (habitId: string): ReadonlySet<string> => byHabit.get(habitId) ?? NO_DATES,
    [byHabit],
  );
  const done = useCallback(
    (habitId: string, date: string): boolean => datesFor(habitId).has(date),
    [datesFor],
  );
  const streak = useCallback(
    (habitId: string): number => computeStreak(byHabit.get(habitId)),
    [byHabit],
  );
  const total = useCallback((habitId: string): number => datesFor(habitId).size, [datesFor]);

  const toggle = useCallback(
    async (habitId: string, date: string = today()) => {
      if (!userId) return;
      // Ignore a second tap on the same day while the first is still being saved.
      const slot = `${habitId}:${date}`;
      if (inFlight.current.has(slot)) return;
      inFlight.current.add(slot);
      try {
        if (done(habitId, date)) {
          const { error } = await supabase
            .from("habit_logs")
            .delete()
            .eq("habit_id", habitId)
            .eq("completed_at", date);
          if (error) {
            toast.error(friendlyError(error.message));
            return;
          }
          queryClient.setQueryData<HabitLog[]>(logsKey, (logs) =>
            (logs ?? []).filter((x) => !(x.habit_id === habitId && x.completed_at === date)),
          );
        } else {
          const { data, error } = await supabase
            .from("habit_logs")
            .insert({ user_id: userId, habit_id: habitId, completed_at: date })
            .select()
            .single();
          if (error) {
            toast.error(friendlyError(error.message));
            return;
          }
          queryClient.setQueryData<HabitLog[]>(logsKey, (logs) => [...(logs ?? []), data]);
        }
      } finally {
        inFlight.current.delete(slot);
      }
    },
    [userId, done, queryClient, logsKey],
  );

  return {
    ...habits,
    loading: habits.loading || (Boolean(userId) && logsQuery.isPending),
    streak,
    done,
    datesFor,
    toggle,
    total,
  };
}
