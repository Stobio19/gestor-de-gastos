import ExcelJS from "exceljs";
import { monthKey, monthlyTotals, type TxType } from "@/lib/finance";
import { formatMonth } from "@/lib/format";

export interface ExportTransaction {
  type: TxType;
  amountCents: number;
  date: Date;
  description: string | null;
  categoryId: string;
}

export interface ExportCategory {
  id: string;
  name: string;
}

// Formato de moneda de Excel: miles con punto, 2 decimales y símbolo €.
// (Excel adapta los separadores al idioma del equipo que abre el archivo.)
const EUR = '#,##0.00 "€";-#,##0.00 "€"';
const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF047857" },
};

/** Los centavos se convierten a euros solo aquí, al escribir la celda (dato ya calculado). */
const toEuros = (cents: number) => cents / 100;

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = HEADER_FILL;
  row.alignment = { vertical: "middle" };
  row.height = 22;
}

/**
 * Construye el libro de Excel con dos hojas:
 * - "Movimientos": una fila por movimiento, con filtros y encabezado fijo.
 * - "Resumen": ingresos, gastos y saldo por mes, y gasto por categoría.
 */
export function buildTransactionsWorkbook({
  transactions,
  categories,
  title,
}: {
  transactions: readonly ExportTransaction[];
  categories: readonly ExportCategory[];
  title: string;
}): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Gestor de gastos";
  wb.title = title;
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const sorted = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());

  // ---- Hoja 1: Movimientos ----
  const ws = wb.addWorksheet("Movimientos", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Fecha", key: "date", width: 12, style: { numFmt: "dd/mm/yyyy" } },
    { header: "Tipo", key: "type", width: 10 },
    { header: "Categoría", key: "category", width: 18 },
    { header: "Descripción", key: "description", width: 32 },
    { header: "Importe", key: "amount", width: 14, style: { numFmt: EUR } },
  ];
  styleHeader(ws.getRow(1));
  for (const t of sorted) {
    const row = ws.addRow({
      date: t.date,
      type: t.type === "INCOME" ? "Ingreso" : "Gasto",
      category: names.get(t.categoryId) ?? "Sin categoría",
      description: t.description ?? "",
      // Los gastos en negativo para que la columna sume el saldo directamente.
      amount: toEuros(t.type === "INCOME" ? t.amountCents : -t.amountCents),
    });
    row.getCell("amount").font = {
      color: { argb: t.type === "INCOME" ? "FF047857" : "FFB91C1C" },
    };
  }
  if (sorted.length > 0) {
    ws.autoFilter = { from: "A1", to: `E${sorted.length + 1}` };
    const total = ws.addRow({
      description: "Saldo",
      amount: { formula: `SUM(E2:E${sorted.length + 1})` },
    });
    total.font = { bold: true };
  }

  // ---- Hoja 2: Resumen ----
  const summary = wb.addWorksheet("Resumen");
  summary.columns = [
    { key: "a", width: 22 },
    { key: "b", width: 16, style: { numFmt: EUR } },
    { key: "c", width: 16, style: { numFmt: EUR } },
    { key: "d", width: 16, style: { numFmt: EUR } },
  ];
  summary.addRow([title]).font = { bold: true, size: 14 };
  summary.addRow([]);

  const months = [...new Set(sorted.map((t) => monthKey(t.date)))];
  styleHeader(summary.addRow(["Mes", "Ingresos", "Gastos", "Saldo"]));
  const totals = months.length
    ? monthlyTotals(sorted, months[months.length - 1], months.length)
    : [];
  for (const m of totals) {
    summary.addRow([
      `${formatMonth(m.month)} ${m.month.slice(0, 4)}`,
      toEuros(m.incomeCents),
      toEuros(m.expenseCents),
      toEuros(m.balanceCents),
    ]);
  }
  const all = totals.reduce(
    (acc, m) => ({
      income: acc.income + m.incomeCents,
      expense: acc.expense + m.expenseCents,
    }),
    { income: 0, expense: 0 },
  );
  summary.addRow([
    "Total",
    toEuros(all.income),
    toEuros(all.expense),
    toEuros(all.income - all.expense),
  ]).font = { bold: true };

  summary.addRow([]);
  styleHeader(summary.addRow(["Categoría (gastos)", "Total", "% del gasto"]));
  // Gasto por categoría en todo el periodo exportado, de mayor a menor.
  const spent = new Map<string, number>();
  for (const t of sorted) {
    if (t.type === "EXPENSE")
      spent.set(t.categoryId, (spent.get(t.categoryId) ?? 0) + t.amountCents);
  }
  const byCategory = [...spent]
    .map(([categoryId, totalCents]) => ({ categoryId, totalCents }))
    .sort((a, b) => b.totalCents - a.totalCents);
  for (const c of byCategory) {
    const row = summary.addRow([
      names.get(c.categoryId) ?? "Sin categoría",
      toEuros(c.totalCents),
      all.expense ? c.totalCents / all.expense : 0,
    ]);
    row.getCell(3).numFmt = "0.0%";
  }

  return wb;
}
