import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { buildTransactionsWorkbook } from "@/lib/export";
import { monthKey } from "@/lib/finance";
import { formatMonth } from "@/lib/format";

/**
 * GET /dashboard/export?period=month|all
 * Descarga los movimientos del usuario ACTUAL en Excel (.xlsx).
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser(); // sin sesión → redirige a /login
  const period = request.nextUrl.searchParams.get("period") === "month" ? "month" : "all";
  const today = new Date();
  const month = monthKey(today);

  const [transactions, categories] = await Promise.all([
    db.transaction.findMany({
      where: {
        userId: user.id,
        ...(period === "month" && { date: { gte: new Date(`${month}-01T00:00:00Z`) } }),
      },
      select: { type: true, amountCents: true, date: true, description: true, categoryId: true },
      orderBy: { date: "asc" },
    }),
    db.category.findMany({ where: { userId: user.id }, select: { id: true, name: true } }),
  ]);

  const title =
    period === "month"
      ? `Movimientos de ${formatMonth(month)} ${month.slice(0, 4)}`
      : "Todos los movimientos";
  const workbook = buildTransactionsWorkbook({ transactions, categories, title });
  const buffer = await workbook.xlsx.writeBuffer();

  const filename = `movimientos-${period === "month" ? month : "todos"}-${today.toISOString().slice(0, 10)}.xlsx`;
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
