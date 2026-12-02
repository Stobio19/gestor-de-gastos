/**
 * Carga datos FICTICIOS en la cuenta demo. Ejecutar con: npm run db:seed
 * Es idempotente: borra solo el usuario demo (y en cascada sus datos) y lo vuelve a crear.
 */
import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEMO_CATEGORIES, DEMO_USER, generateDemoData } from "../src/lib/demo-data";

const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const { transactions, budgets } = generateDemoData({ today: new Date() });

  await db.user.deleteMany({ where: { email: DEMO_USER.email } });

  const user = await db.user.create({
    data: {
      ...DEMO_USER,
      categories: {
        create: DEMO_CATEGORIES.map(({ name, type, color, icon }) => ({ name, type, color, icon })),
      },
    },
    include: { categories: true },
  });

  const categoryId = (key: string) => {
    const name = DEMO_CATEGORIES.find((c) => c.key === key)!.name;
    return user.categories.find((c) => c.name === name)!.id;
  };

  await db.transaction.createMany({
    data: transactions.map((t) => ({
      userId: user.id,
      categoryId: categoryId(t.categoryKey),
      type: t.type,
      amountCents: t.amountCents,
      date: t.date,
      description: t.description,
    })),
  });

  await db.budget.createMany({
    data: budgets.map((b) => ({
      userId: user.id,
      categoryId: categoryId(b.categoryKey),
      month: b.month,
      limitCents: b.limitCents,
    })),
  });

  console.log(
    `Demo lista: ${user.categories.length} categorías, ${transactions.length} movimientos, ${budgets.length} presupuestos.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
