import { addDays, iso } from "@/lib/dates";

/** Groups completion dates (YYYY-MM-DD) by habit. */
export function groupDatesByHabit(
  logs: readonly { habit_id: string; completed_at: string }[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const log of logs) {
    const bucket = map.get(log.habit_id) ?? new Set<string>();
    bucket.add(log.completed_at);
    map.set(log.habit_id, bucket);
  }
  return map;
}

/**
 * Consecutive days done, counting back from today. A day not yet marked today
 * does not break the sequence: it then counts back from yesterday.
 */
export function computeStreak(
  dates: ReadonlySet<string> | undefined,
  now: Date = new Date(),
): number {
  if (!dates || dates.size === 0) return 0;
  let day = dates.has(iso(now)) ? now : addDays(now, -1);
  let count = 0;
  while (dates.has(iso(day))) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}
