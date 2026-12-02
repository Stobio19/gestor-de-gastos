// Las fechas @db.Date llegan como medianoche UTC: se formatean en UTC para no mover el día.
const dayFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("es-ES", { month: "long", timeZone: "UTC" });
const shortMonthFormatter = new Intl.DateTimeFormat("es-ES", { month: "short", timeZone: "UTC" });

/** 2026-12-02 → "2 dic" */
export function formatDay(date: Date): string {
  return dayFormatter.format(date).replace(".", "");
}

/** "2026-12" → "diciembre" (o "dic" con short) */
export function formatMonth(key: string, short = false): string {
  const date = new Date(`${key}-01T00:00:00Z`);
  return (short ? shortMonthFormatter : monthFormatter).format(date).replace(".", "");
}
