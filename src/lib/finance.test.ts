import { describe, expect, it } from "vitest";
import {
  budgetStatus,
  expensesByCategory,
  lastMonthKeys,
  monthKey,
  monthlyTotals,
  summarizeMonth,
  type TxLike,
} from "./finance";

// Datos ficticios pequeños, con resultados fáciles de calcular a mano.
const d = (iso: string) => new Date(`${iso}T00:00:00Z`); // como llega una columna @db.Date
const txs: TxLike[] = [
  { type: "INCOME", amountCents: 245000, date: d("2026-11-01"), categoryId: "salary" },
  { type: "EXPENSE", amountCents: 75000, date: d("2026-11-03"), categoryId: "housing" },
  { type: "EXPENSE", amountCents: 4250, date: d("2026-11-10"), categoryId: "food" },
  { type: "EXPENSE", amountCents: 1890, date: d("2026-11-30"), categoryId: "food" },
  { type: "INCOME", amountCents: 245000, date: d("2026-12-01"), categoryId: "salary" },
  { type: "INCOME", amountCents: 30000, date: d("2026-12-01"), categoryId: "freelance" },
  { type: "EXPENSE", amountCents: 75000, date: d("2026-12-03"), categoryId: "housing" },
  { type: "EXPENSE", amountCents: 3310, date: d("2026-12-02"), categoryId: "food" },
  { type: "EXPENSE", amountCents: 2500, date: d("2026-12-02"), categoryId: "transport" },
];

describe("monthKey", () => {
  it("usa la fecha UTC: el 1 de diciembre no se cuela en noviembre", () => {
    expect(monthKey(d("2026-12-01"))).toBe("2026-12");
    expect(monthKey(d("2026-11-30"))).toBe("2026-11");
  });
});

describe("lastMonthKeys", () => {
  it("devuelve meses en orden y cruza el cambio de año", () => {
    expect(lastMonthKeys("2027-02", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
});

describe("summarizeMonth", () => {
  it("calcula ingresos, gastos y saldo de diciembre", () => {
    expect(summarizeMonth(txs, "2026-12")).toEqual({
      incomeCents: 275000,
      expenseCents: 80810,
      balanceCents: 194190,
    });
  });

  it("calcula noviembre sin mezclar movimientos de otros meses", () => {
    expect(summarizeMonth(txs, "2026-11")).toEqual({
      incomeCents: 245000,
      expenseCents: 81140,
      balanceCents: 163860,
    });
  });

  it("devuelve ceros en un mes sin movimientos", () => {
    expect(summarizeMonth(txs, "2026-06")).toEqual({
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
    });
  });

  it("permite saldo negativo cuando se gasta más de lo que entra", () => {
    const overspent: TxLike[] = [
      { type: "INCOME", amountCents: 10000, date: d("2026-12-01"), categoryId: "salary" },
      { type: "EXPENSE", amountCents: 12550, date: d("2026-12-05"), categoryId: "leisure" },
    ];
    expect(summarizeMonth(overspent, "2026-12").balanceCents).toBe(-2550);
  });
});

describe("expensesByCategory", () => {
  it("agrupa solo gastos del mes y ordena de mayor a menor", () => {
    expect(expensesByCategory(txs, "2026-11")).toEqual([
      { categoryId: "housing", totalCents: 75000 },
      { categoryId: "food", totalCents: 6140 },
    ]);
  });
});

describe("monthlyTotals", () => {
  it("incluye los meses vacíos para que el gráfico no tenga huecos", () => {
    const result = monthlyTotals(txs, "2026-12", 3);
    expect(result.map((r) => r.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(result[0]).toMatchObject({ incomeCents: 0, expenseCents: 0 });
    expect(result[2].balanceCents).toBe(194190);
  });
});

describe("budgetStatus", () => {
  it.each([
    [0, 45000, 0, "ok"],
    [35999, 45000, 79, "ok"],
    [36000, 45000, 80, "warning"], // justo el 80 %
    [38250, 45000, 85, "warning"],
    [44999, 45000, 99, "warning"],
    [45000, 45000, 100, "over"], // justo el 100 %
    [15600, 15000, 104, "over"],
  ] as const)("gastado %i de %i → %i %% (%s)", (spent, limit, percent, level) => {
    expect(budgetStatus(spent, limit)).toEqual({ percent, level });
  });

  it("rechaza un límite de cero o negativo", () => {
    expect(() => budgetStatus(100, 0)).toThrow(RangeError);
  });
});
