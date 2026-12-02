/**
 * Generador de datos FICTICIOS para la cuenta demo y las pruebas.
 * Es determinista: con la misma semilla y fecha produce exactamente los mismos datos.
 */
import type { TxType } from "./finance";
import { lastMonthKeys } from "./finance";

export interface DemoCategory {
  key: string;
  name: string;
  type: TxType;
  color: string;
  icon: string;
}

export interface DemoTransaction {
  categoryKey: string;
  type: TxType;
  amountCents: number;
  date: Date;
  description: string;
}

export interface DemoBudget {
  categoryKey: string;
  month: Date;
  limitCents: number;
}

export const DEMO_USER = { name: "Usuario Demo", email: "demo@gestor-de-gastos.test" } as const;

export const DEMO_CATEGORIES: readonly DemoCategory[] = [
  { key: "salary", name: "Salario", type: "INCOME", color: "#059669", icon: "Briefcase" },
  { key: "freelance", name: "Freelance", type: "INCOME", color: "#0d9488", icon: "Laptop" },
  { key: "housing", name: "Vivienda", type: "EXPENSE", color: "#7c3aed", icon: "House" },
  { key: "food", name: "Comida", type: "EXPENSE", color: "#16a34a", icon: "ShoppingCart" },
  { key: "transport", name: "Transporte", type: "EXPENSE", color: "#0284c7", icon: "Bus" },
  { key: "leisure", name: "Ocio", type: "EXPENSE", color: "#e11d48", icon: "Gamepad2" },
  { key: "health", name: "Salud", type: "EXPENSE", color: "#ea580c", icon: "HeartPulse" },
  {
    key: "subscriptions",
    name: "Suscripciones",
    type: "EXPENSE",
    color: "#d97706",
    icon: "Repeat",
  },
];

/** PRNG pequeño y determinista (mulberry32). */
function createRandom(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(items: readonly T[]) => items[int(0, items.length - 1)];
  return { int, pick };
}

const DESCRIPTIONS: Record<string, readonly string[]> = {
  food: ["Supermercado", "Frutería", "Panadería", "Cena con amigos", "Menú del día"],
  transport: ["Abono de transporte", "Taxi", "Gasolina", "Bicicleta compartida"],
  leisure: ["Cine", "Concierto", "Libro", "Videojuego", "Escapada de fin de semana"],
  health: ["Farmacia", "Dentista", "Gimnasio"],
  freelance: ["Proyecto web", "Clase particular", "Traducción"],
};

/**
 * Genera movimientos de los `months` meses que terminan en el mes de `today`,
 * sin fechas posteriores a `today`.
 */
export function generateDemoData({
  today,
  months = 6,
  seed = 42,
}: {
  today: Date;
  months?: number;
  seed?: number;
}): { transactions: DemoTransaction[]; budgets: DemoBudget[] } {
  const rnd = createRandom(seed);
  const todayKey = today.toISOString().slice(0, 10);
  const transactions: DemoTransaction[] = [];

  const add = (
    categoryKey: string,
    year: number,
    monthIndex: number,
    day: number,
    amountCents: number,
    description: string,
  ) => {
    const date = new Date(Date.UTC(year, monthIndex, day));
    if (date.toISOString().slice(0, 10) > todayKey) return;
    const type = DEMO_CATEGORIES.find((c) => c.key === categoryKey)!.type;
    transactions.push({ categoryKey, type, amountCents, date, description });
  };

  for (const key of lastMonthKeys(today.toISOString().slice(0, 7), months)) {
    const [y, m] = key.split("-").map(Number);
    const mi = m - 1;
    const day = () => rnd.int(1, 28);

    add("salary", y, mi, 1, 245000, "Nómina");
    add("housing", y, mi, 3, 75000, "Alquiler");
    add("subscriptions", y, mi, 5, 1299, "Plataforma de streaming");
    add("subscriptions", y, mi, 12, 999, "Música en streaming");

    for (let i = rnd.int(0, 2); i > 0; i--)
      add("freelance", y, mi, day(), rnd.int(15000, 60000), rnd.pick(DESCRIPTIONS.freelance));
    for (let i = rnd.int(8, 12); i > 0; i--)
      add("food", y, mi, day(), rnd.int(800, 6000), rnd.pick(DESCRIPTIONS.food));
    for (let i = rnd.int(4, 8); i > 0; i--)
      add("transport", y, mi, day(), rnd.int(150, 4000), rnd.pick(DESCRIPTIONS.transport));
    for (let i = rnd.int(2, 5); i > 0; i--)
      add("leisure", y, mi, day(), rnd.int(800, 7000), rnd.pick(DESCRIPTIONS.leisure));
    for (let i = rnd.int(0, 2); i > 0; i--)
      add("health", y, mi, day(), rnd.int(500, 8000), rnd.pick(DESCRIPTIONS.health));
  }

  transactions.sort((a, b) => a.date.getTime() - b.date.getTime());

  const currentMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const budgets: DemoBudget[] = [
    { categoryKey: "food", month: currentMonth, limitCents: 45000 },
    { categoryKey: "transport", month: currentMonth, limitCents: 12000 },
    { categoryKey: "leisure", month: currentMonth, limitCents: 15000 },
    { categoryKey: "subscriptions", month: currentMonth, limitCents: 3000 },
  ];

  return { transactions, budgets };
}
