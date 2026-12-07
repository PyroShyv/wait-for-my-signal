export function iso(d: Date = new Date()): string {
  return d.toLocaleDateString("sv-SE");
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function today(): string {
  return iso();
}

export function fmtDate(s?: string | null): string {
  if (!s) return "";
  const normalized = s.length === 10 ? `${s}T12:00:00` : s;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("pt-BR");
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}
