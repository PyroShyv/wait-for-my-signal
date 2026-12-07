import { describe, expect, it } from "vitest";
import { addDays, fmtDate, iso } from "@/lib/dates";

describe("dates", () => {
  it("writes a date as YYYY-MM-DD in local time", () => {
    expect(iso(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("moves across month and year boundaries", () => {
    expect(iso(addDays(new Date(2026, 0, 1), -1))).toBe("2025-12-31");
    expect(iso(addDays(new Date(2024, 1, 28), 2))).toBe("2024-03-01");
  });

  it("does not change the date it starts from", () => {
    const start = new Date(2026, 5, 10);
    addDays(start, 5);
    expect(iso(start)).toBe("2026-06-10");
  });

  it("shows a saved day in Brazilian format without slipping to the day before", () => {
    expect(fmtDate("2026-03-01")).toBe("01/03/2026");
  });

  it("returns empty text for a missing date and the raw text for an invalid one", () => {
    expect(fmtDate(null)).toBe("");
    expect(fmtDate("não é data")).toBe("não é data");
  });
});
