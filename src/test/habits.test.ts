import { describe, expect, it } from "vitest";
import { computeStreak, groupDatesByHabit } from "@/lib/habits";

const NOW = new Date(2026, 11, 7, 10, 0); // 2026-12-07

describe("habit streak", () => {
  it("is zero with no days done", () => {
    expect(computeStreak(undefined, NOW)).toBe(0);
    expect(computeStreak(new Set(), NOW)).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    expect(computeStreak(new Set(["2026-12-05", "2026-12-06", "2026-12-07"]), NOW)).toBe(3);
  });

  it("keeps the sequence when today is not marked yet", () => {
    expect(computeStreak(new Set(["2026-12-05", "2026-12-06"]), NOW)).toBe(2);
  });

  it("stops at the first missed day", () => {
    expect(
      computeStreak(new Set(["2026-12-03", "2026-12-05", "2026-12-06", "2026-12-07"]), NOW),
    ).toBe(3);
  });

  it("is zero when the last day done was before yesterday", () => {
    expect(computeStreak(new Set(["2026-12-04", "2026-12-05"]), NOW)).toBe(0);
  });

  it("crosses a month boundary", () => {
    const firstOfMonth = new Date(2026, 11, 1, 8, 0);
    expect(computeStreak(new Set(["2026-11-29", "2026-11-30", "2026-12-01"]), firstOfMonth)).toBe(
      3,
    );
  });
});

describe("habit logs", () => {
  it("groups days by habit and ignores repeated days", () => {
    const map = groupDatesByHabit([
      { habit_id: "a", completed_at: "2026-12-01" },
      { habit_id: "a", completed_at: "2026-12-01" },
      { habit_id: "a", completed_at: "2026-12-02" },
      { habit_id: "b", completed_at: "2026-12-02" },
    ]);
    expect(map.get("a")?.size).toBe(2);
    expect(map.get("b")?.has("2026-12-02")).toBe(true);
    expect(map.get("c")).toBeUndefined();
  });
});
