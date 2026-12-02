import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { DEMO_CATEGORIES, generateDemoData } from "./demo-data";
import { buildTransactionsWorkbook, type ExportTransaction } from "./export";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);
const categories = [
  { id: "salary", name: "Salario" },
  { id: "food", name: "Comida" },
  { id: "housing", name: "Vivienda" },
];
// Datos ficticios con totales fáciles de comprobar a mano.
const transactions: ExportTransaction[] = [
  {
    type: "EXPENSE",
    amountCents: 4250,
    date: d("2026-11-10"),
    description: "Supermercado",
    categoryId: "food",
  },
  {
    type: "INCOME",
    amountCents: 245000,
    date: d("2026-11-01"),
    description: "Nómina",
    categoryId: "salary",
  },
  {
    type: "EXPENSE",
    amountCents: 75000,
    date: d("2026-12-03"),
    description: null,
    categoryId: "housing",
  },
];

/** Escribe el libro a bytes y lo vuelve a leer, como haría Excel. */
async function roundTrip(wb: ExcelJS.Workbook) {
  const buffer = await wb.xlsx.writeBuffer();
  const read = new ExcelJS.Workbook();
  await read.xlsx.load(buffer as ArrayBuffer);
  return read;
}

describe("buildTransactionsWorkbook", () => {
  it("crea las hojas Movimientos y Resumen", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions, categories, title: "Prueba" }),
    );
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Movimientos", "Resumen"]);
  });

  it("escribe una fila por movimiento, ordenadas por fecha, con gastos en negativo", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions, categories, title: "Prueba" }),
    );
    const ws = wb.getWorksheet("Movimientos")!;
    expect(ws.getRow(1).values).toEqual([
      undefined,
      "Fecha",
      "Tipo",
      "Categoría",
      "Descripción",
      "Importe",
    ]);
    const rows = [2, 3, 4].map((r) => ws.getRow(r));
    expect(rows.map((r) => r.getCell(4).value)).toEqual(["Nómina", "Supermercado", ""]);
    expect(rows.map((r) => r.getCell(3).value)).toEqual(["Salario", "Comida", "Vivienda"]);
    expect(rows.map((r) => r.getCell(5).value)).toEqual([2450, -42.5, -750]);
    expect(rows[0].getCell(1).value).toEqual(d("2026-11-01"));
  });

  it("aplica formato de moneda en euros a los importes", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions, categories, title: "Prueba" }),
    );
    expect(wb.getWorksheet("Movimientos")!.getRow(2).getCell(5).numFmt).toContain("€");
  });

  it("añade una fila de saldo con fórmula SUM", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions, categories, title: "Prueba" }),
    );
    const cell = wb.getWorksheet("Movimientos")!.getRow(5).getCell(5);
    expect(cell.formula).toBe("SUM(E2:E4)");
  });

  it("resume por mes y por categoría", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions, categories, title: "Prueba" }),
    );
    const ws = wb.getWorksheet("Resumen")!;
    const values = ws
      .getSheetValues()
      .filter(Boolean)
      .map((r) => (r as unknown[]).slice(1));
    expect(values).toContainEqual(["noviembre 2026", 2450, 42.5, 2407.5]);
    expect(values).toContainEqual(["diciembre 2026", 0, 750, -750]);
    expect(values).toContainEqual(["Total", 2450, 792.5, 1657.5]);
    expect(values).toContainEqual(["Vivienda", 750, 750 / 792.5]);
  });

  it("funciona sin movimientos", async () => {
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions: [], categories, title: "Vacío" }),
    );
    expect(wb.getWorksheet("Movimientos")!.rowCount).toBe(1);
  });

  it("exporta los 6 meses de datos demo y el saldo cuadra al céntimo", async () => {
    const { transactions: demo } = generateDemoData({ today: d("2026-12-15") });
    const cats = DEMO_CATEGORIES.map((c) => ({ id: c.key, name: c.name }));
    const txs = demo.map((t) => ({ ...t, categoryId: t.categoryKey }));
    const wb = await roundTrip(
      buildTransactionsWorkbook({ transactions: txs, categories: cats, title: "Demo" }),
    );

    const ws = wb.getWorksheet("Movimientos")!;
    expect(ws.rowCount).toBe(txs.length + 2); // encabezado + filas + saldo
    // Sumar en centavos (enteros) los importes leídos del Excel da el saldo exacto.
    let cents = 0;
    for (let r = 2; r <= txs.length + 1; r++)
      cents += Math.round(Number(ws.getRow(r).getCell(5).value) * 100);
    const expected = txs.reduce(
      (a, t) => a + (t.type === "INCOME" ? t.amountCents : -t.amountCents),
      0,
    );
    expect(cents).toBe(expected);
  });
});
