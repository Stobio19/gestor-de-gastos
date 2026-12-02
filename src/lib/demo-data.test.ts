import { describe, expect, it } from "vitest";
import { DEMO_CATEGORIES, generateDemoData } from "./demo-data";
import {
  budgetStatus,
  expensesByCategory,
  monthKey,
  monthlyTotals,
  summarizeMonth,
} from "./finance";

const today = new Date("2026-12-15T00:00:00Z");
const { transactions, budgets } = generateDemoData({ today });
// Adaptamos los datos demo al formato que esperan las funciones de cálculo.
const txs = transactions.map((t) => ({ ...t, categoryId: t.categoryKey }));

describe("generateDemoData", () => {
  it("es determinista: misma semilla, mismos datos", () => {
    expect(generateDemoData({ today })).toEqual(generateDemoData({ today }));
  });

  it("cambia con otra semilla", () => {
    expect(generateDemoData({ today, seed: 7 }).transactions).not.toEqual(transactions);
  });

  it("solo genera montos enteros positivos en centavos", () => {
    for (const t of transactions) {
      expect(Number.isInteger(t.amountCents)).toBe(true);
      expect(t.amountCents).toBeGreaterThan(0);
    }
  });

  it("no genera movimientos en el futuro ni fuera de los 6 meses", () => {
    const keys = new Set(transactions.map((t) => monthKey(t.date)));
    expect([...keys].sort()).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(transactions.every((t) => t.date <= today)).toBe(true);
  });

  it("el tipo de cada movimiento coincide con el de su categoría", () => {
    const typeByKey = new Map(DEMO_CATEGORIES.map((c) => [c.key, c.type]));
    for (const t of transactions) expect(t.type).toBe(typeByKey.get(t.categoryKey));
  });

  it("los presupuestos apuntan a categorías de gasto del mes actual", () => {
    const expenseKeys = DEMO_CATEGORIES.filter((c) => c.type === "EXPENSE").map((c) => c.key);
    for (const b of budgets) {
      expect(expenseKeys).toContain(b.categoryKey);
      expect(monthKey(b.month)).toBe("2026-12");
    }
  });
});

describe("cálculos sobre los datos demo", () => {
  it("cada mes completo cobra la nómina y paga el alquiler", () => {
    for (const month of ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]) {
      const s = summarizeMonth(txs, month);
      expect(s.incomeCents).toBeGreaterThanOrEqual(245000);
      expect(s.expenseCents).toBeGreaterThanOrEqual(75000);
    }
  });

  it("el saldo de 6 meses coincide con sumar todos los movimientos", () => {
    const totals = monthlyTotals(txs, "2026-12", 6);
    const fromMonths = totals.reduce((acc, m) => acc + m.balanceCents, 0);
    const direct = txs.reduce(
      (acc, t) => acc + (t.type === "INCOME" ? t.amountCents : -t.amountCents),
      0,
    );
    expect(fromMonths).toBe(direct);
  });

  it("el gasto por categoría suma lo mismo que el gasto total del mes", () => {
    const month = "2026-11";
    const byCategory = expensesByCategory(txs, month).reduce((a, c) => a + c.totalCents, 0);
    expect(byCategory).toBe(summarizeMonth(txs, month).expenseCents);
  });

  it("calcula un estado válido para cada presupuesto demo", () => {
    const spent = new Map(
      expensesByCategory(txs, "2026-12").map((c) => [c.categoryId, c.totalCents]),
    );
    for (const b of budgets) {
      const status = budgetStatus(spent.get(b.categoryKey) ?? 0, b.limitCents);
      expect(["ok", "warning", "over"]).toContain(status.level);
      expect(status.percent).toBeGreaterThanOrEqual(0);
    }
  });
});
