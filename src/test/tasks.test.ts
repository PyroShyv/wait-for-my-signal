import { describe, expect, it } from "vitest";
import { compareTasks, isOverdue } from "@/lib/tasks";

const task = (title: string, completed: boolean, priority: string, due_date: string | null) => ({
  title,
  completed,
  priority,
  due_date,
});

describe("task order", () => {
  it("lists pending first, then by priority, then by closest date", () => {
    const sorted = [
      task("feita alta", true, "alta", null),
      task("baixa", false, "baixa", "2026-01-01"),
      task("alta sem data", false, "alta", null),
      task("alta com data", false, "alta", "2026-05-01"),
      task("média", false, "media", null),
    ].sort(compareTasks);
    expect(sorted.map((t) => t.title)).toEqual([
      "alta com data",
      "alta sem data",
      "média",
      "baixa",
      "feita alta",
    ]);
  });
});

describe("late tasks", () => {
  it("is late only when open and dated before today", () => {
    expect(isOverdue({ completed: false, due_date: "2026-12-06" }, "2026-12-07")).toBe(true);
    expect(isOverdue({ completed: false, due_date: "2026-12-07" }, "2026-12-07")).toBe(false);
    expect(isOverdue({ completed: true, due_date: "2026-12-01" }, "2026-12-07")).toBe(false);
    expect(isOverdue({ completed: false, due_date: null }, "2026-12-07")).toBe(false);
  });
});
