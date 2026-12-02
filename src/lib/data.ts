import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { addDays, iso, today } from "@/lib/dates";

export { iso, addDays, today };

type PublicTables = Database["public"]["Tables"];
type TableName = keyof PublicTables;
type RowOf<T extends TableName> = PublicTables[T]["Row"];

export function friendlyError(msg?: string): string {
  if (!msg) return "Algo deu errado. Tente novamente.";
  if (/failed to fetch|network|load failed/i.test(msg)) {
    return "Sem conexão com o servidor. Verifique sua internet e tente de novo.";
  }
  return msg;
}

export function useTable<T extends TableName>(
  table: T,
  { order = "created_at", asc = false }: { order?: string; asc?: boolean } = {},
) {
  const { user } = useAuth();
  const [rows, setRows] = useState<RowOf<T>[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }
    setErrorMsg(null);
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order(order, { ascending: asc });
    if (error) {
      const msg = friendlyError(error.message);
      setErrorMsg(msg);
      toast.error(`Erro ao carregar: ${msg}`);
    } else {
      setRows((data ?? []) as unknown as RowOf<T>[]);
    }
    setLoading(false);
  }, [table, order, asc, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = useCallback(
    async (values: Record<string, unknown>): Promise<RowOf<T> | null> => {
      if (!user) return null;
      const payload = { ...values, user_id: user.id } as never;
      const { data, error } = await supabase.from(table).insert(payload).select().single();
      if (error) {
        toast.error(`Não foi possível salvar: ${friendlyError(error.message)}`);
        return null;
      }
      await load();
      return data as unknown as RowOf<T>;
    },
    [table, user, load],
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
      setRows((prev) => prev.map((x) => ((x as { id: string }).id === id ? updated : x)));
      return updated;
    },
    [table],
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
      setRows((prev) => prev.filter((x) => (x as { id: string }).id !== id));
      return true;
    },
    [table],
  );

  return { rows, loading, errorMsg, add, update, remove, reload: load };
}

type HabitLog = RowOf<"habit_logs">;

export function useHabits() {
  const { user } = useAuth();
  const habits = useTable("habits", { order: "created_at", asc: true });
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const loadLogs = useCallback(async () => {
    if (!user) {
      setLogs([]);
      setLoadingLogs(false);
      return;
    }
    const since = iso(addDays(new Date(), -400));
    const { data, error } = await supabase
      .from("habit_logs")
      .select("*")
      .gte("completed_at", since);
    if (error) {
      toast.error(`Erro ao carregar registros: ${friendlyError(error.message)}`);
    } else {
      setLogs(data ?? []);
    }
    setLoadingLogs(false);
  }, [user]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const byHabit = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const l of logs) {
      const bucket = map[l.habit_id] ?? new Set<string>();
      bucket.add(l.completed_at);
      map[l.habit_id] = bucket;
    }
    return map;
  }, [logs]);

  const streak = useCallback(
    (habitId: string): number => {
      const set = byHabit[habitId];
      if (!set) return 0;
      let d = new Date();
      if (!set.has(iso(d))) d = addDays(d, -1);
      let count = 0;
      while (set.has(iso(d))) {
        count++;
        d = addDays(d, -1);
      }
      return count;
    },
    [byHabit],
  );

  const done = useCallback(
    (habitId: string, date: string): boolean => Boolean(byHabit[habitId]?.has(date)),
    [byHabit],
  );

  const datesFor = useCallback(
    (habitId: string): Set<string> => byHabit[habitId] ?? new Set<string>(),
    [byHabit],
  );

  const toggle = useCallback(
    async (habitId: string, date: string = today()) => {
      if (!user) return;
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
        setLogs((prev) => prev.filter((x) => !(x.habit_id === habitId && x.completed_at === date)));
      } else {
        const { data, error } = await supabase
          .from("habit_logs")
          .insert({ user_id: user.id, habit_id: habitId, completed_at: date })
          .select()
          .single();
        if (error) {
          toast.error(friendlyError(error.message));
          return;
        }
        if (data) setLogs((prev) => [...prev, data]);
      }
    },
    [user, done],
  );

  const total = useCallback((habitId: string): number => byHabit[habitId]?.size ?? 0, [byHabit]);

  return {
    ...habits,
    loading: habits.loading || loadingLogs,
    streak,
    done,
    datesFor,
    toggle,
    total,
  };
}