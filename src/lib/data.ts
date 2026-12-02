import "server-only";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import {
  budgetStatus,
  expensesByCategory,
  lastMonthKeys,
  monthKey,
  monthlyTotals,
  summarizeMonth,
} from "@/lib/finance";

/**
 * Datos del panel del usuario ACTUAL. No recibe userId como parámetro a propósito:
 * lo resuelve de la sesión, así nadie puede pedir los datos de otra persona.
 */
export async function getDashboardData(now?: Date) {
  // Primero la sesión (marca la petición como dinámica) y después la fecha actual.
  const user = await getCurrentUser();
  const month = monthKey(now ?? new Date());
  const [firstMonth] = lastMonthKeys(month, 6);
  const since = new Date(`${firstMonth}-01T00:00:00Z`);
  const monthStart = new Date(`${month}-01T00:00:00Z`);

  const [categories, transactions, budgets, recent] = await Promise.all([
    db.category.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, color: true, type: true },
    }),
    db.transaction.findMany({
      where: { userId: user.id, date: { gte: since } },
      select: { type: true, amountCents: true, date: true, categoryId: true },
    }),
    db.budget.findMany({
      where: { userId: user.id, month: monthStart },
      select: { id: true, categoryId: true, limitCents: true },
    }),
    db.transaction.findMany({
      where: { userId: user.id },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 8,
      select: {
        id: true,
        type: true,
        amountCents: true,
        date: true,
        description: true,
        categoryId: true,
      },
    }),
  ]);

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const byCategory = expensesByCategory(transactions, month);
  const spentById = new Map(byCategory.map((c) => [c.categoryId, c.totalCents]));

  return {
    user,
    month,
    summary: summarizeMonth(transactions, month),
    trend: monthlyTotals(transactions, month, 6),
    byCategory: byCategory.map((c) => ({ ...c, category: categoryById.get(c.categoryId) })),
    budgets: budgets.map((b) => {
      const spentCents = spentById.get(b.categoryId) ?? 0;
      return {
        id: b.id,
        category: categoryById.get(b.categoryId),
        spentCents,
        limitCents: b.limitCents,
        ...budgetStatus(spentCents, b.limitCents),
      };
    }),
    recent: recent.map((t) => ({ ...t, category: categoryById.get(t.categoryId) })),
  };
}
