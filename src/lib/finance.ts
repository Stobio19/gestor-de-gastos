/**
 * Cálculos financieros puros (sin base de datos), para poder probarlos con datos ficticios.
 * Todos los montos son enteros en centavos.
 *
 * Fechas: las columnas `@db.Date` llegan como medianoche UTC. Agrupamos por mes con la
 * fecha UTC; si usáramos la hora local, en América el 1 de diciembre caería en noviembre.
 */

export type TxType = "INCOME" | "EXPENSE";

export interface TxLike {
  type: TxType;
  amountCents: number;
  date: Date;
  categoryId: string;
}

/** "2026-12" a partir de una fecha (en UTC). */
export function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

/** Los `count` meses que terminan en `endMonth`, del más antiguo al más reciente. */
export function lastMonthKeys(endMonth: string, count: number): string[] {
  const [y, m] = endMonth.split("-").map(Number);
  return Array.from({ length: count }, (_, i) =>
    monthKey(new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1))),
  );
}

export interface MonthSummary {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

export function summarizeMonth(txs: readonly TxLike[], month: string): MonthSummary {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const tx of txs) {
    if (monthKey(tx.date) !== month) continue;
    if (tx.type === "INCOME") incomeCents += tx.amountCents;
    else expenseCents += tx.amountCents;
  }
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

/** Gasto total por categoría en un mes, de mayor a menor. */
export function expensesByCategory(
  txs: readonly TxLike[],
  month: string,
): { categoryId: string; totalCents: number }[] {
  const totals = new Map<string, number>();
  for (const tx of txs) {
    if (tx.type !== "EXPENSE" || monthKey(tx.date) !== month) continue;
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amountCents);
  }
  return [...totals]
    .map(([categoryId, totalCents]) => ({ categoryId, totalCents }))
    .sort((a, b) => b.totalCents - a.totalCents);
}

/** Ingresos y gastos de los últimos `count` meses (incluye meses sin movimientos, en 0). */
export function monthlyTotals(txs: readonly TxLike[], endMonth: string, count = 6) {
  return lastMonthKeys(endMonth, count).map((month) => ({
    month,
    ...summarizeMonth(txs, month),
  }));
}

export type BudgetLevel = "ok" | "warning" | "over";

/** Estado de un presupuesto: aviso desde el 80 %, excedido desde el 100 %. */
export function budgetStatus(
  spentCents: number,
  limitCents: number,
): { percent: number; level: BudgetLevel } {
  if (limitCents <= 0) throw new RangeError("El límite del presupuesto debe ser positivo");
  // Comparación con enteros (spent * 100 vs limit * 80) para no depender de decimales.
  const level: BudgetLevel =
    spentCents >= limitCents ? "over" : spentCents * 100 >= limitCents * 80 ? "warning" : "ok";
  return { percent: Math.floor((spentCents * 100) / limitCents), level };
}
