/**
 * Utilidades de dinero. Todos los montos viajan y se guardan como ENTEROS en centavos
 * (15,50 → 1550) para evitar errores de coma flotante (0.1 + 0.2 !== 0.3).
 */

export const APP_LOCALE = "es-ES";
export const APP_CURRENCY = "EUR";

/** Monto máximo por movimiento: 20.000.000,00 (el Int de PostgreSQL llega a 2.147.483.647). */
export const MAX_AMOUNT_CENTS = 2_000_000_000;

/**
 * Convierte texto escrito por el usuario a centavos sin pasar por float.
 * Acepta "15", "15,5", "15,50", "15.50", "1.234,56", "1,234.56", "1.234".
 * Devuelve null si el texto no es un monto válido. No acepta negativos.
 */
export function parseAmountToCents(input: string): number | null {
  const raw = input.trim().replace(/\s|€|\$/g, "");
  if (!/^\d[\d.,]*$/.test(raw)) return null;

  const lastDot = raw.lastIndexOf(".");
  const lastComma = raw.lastIndexOf(",");
  let intPart = raw;
  let fracPart = "";

  if (lastDot !== -1 && lastComma !== -1) {
    // Ambos presentes: el último es el separador decimal.
    const sep = lastDot > lastComma ? "." : ",";
    const thousands = sep === "." ? "," : ".";
    const idx = raw.lastIndexOf(sep);
    intPart = raw.slice(0, idx);
    fracPart = raw.slice(idx + 1);
    if (!isValidGrouping(intPart, thousands)) return null;
    intPart = intPart.split(thousands).join("");
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? "." : ",";
    const parts = raw.split(sep);
    const tail = parts[parts.length - 1];
    if (parts.length === 2 && tail.length <= 2) {
      // Un solo separador seguido de 1-2 dígitos: es decimal.
      [intPart, fracPart] = parts;
    } else if (isValidGrouping(raw, sep)) {
      // Separador de miles: "1.234" o "1.234.567".
      intPart = parts.join("");
    } else {
      return null;
    }
  }

  if (intPart === "" || !/^\d+$/.test(intPart) || !/^\d{0,2}$/.test(fracPart)) return null;

  const cents = Number(intPart) * 100 + Number(fracPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > MAX_AMOUNT_CENTS) return null;
  return cents;
}

function isValidGrouping(value: string, sep: string): boolean {
  const groups = value.split(sep);
  return /^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((g) => /^\d{3}$/.test(g));
}

const formatter = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
});

/** Formatea centavos para mostrar: 1550 → "15,50 €". */
export function formatCents(cents: number): string {
  return formatter.format(cents / 100);
}

/** Suma montos en centavos (enteros: el resultado es exacto). */
export function sumCents(values: readonly number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}
