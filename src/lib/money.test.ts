import { describe, expect, it } from "vitest";
import { formatCents, parseAmountToCents, sumCents } from "./money";

describe("parseAmountToCents", () => {
  it.each([
    ["15", 1500],
    ["15,5", 1550],
    ["15,50", 1550],
    ["15.50", 1550],
    ["0,01", 1],
    ["1.234", 123400],
    ["1.234,56", 123456],
    ["1,234.56", 123456],
    ["1.234.567,89", 123456789],
    [" 20,00 € ", 2000],
  ])("%s → %i centavos", (input, expected) => {
    expect(parseAmountToCents(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.23.4", "12,34,56", ",50", "1e5", "30000000"])(
    "rechaza %s",
    (input) => {
      expect(parseAmountToCents(input)).toBeNull();
    },
  );

  it("evita el error de coma flotante (0,1 + 0,2)", () => {
    const a = parseAmountToCents("0,1")!;
    const b = parseAmountToCents("0,2")!;
    expect(a + b).toBe(parseAmountToCents("0,3"));
  });
});

describe("sumCents", () => {
  it("suma enteros de forma exacta", () => {
    expect(sumCents([10, 20, 30])).toBe(60);
    expect(sumCents([])).toBe(0);
  });
});

describe("formatCents", () => {
  it("formatea en euros con locale español", () => {
    // Intl usa un espacio duro antes del símbolo; lo normalizamos para comparar.
    expect(formatCents(1234567).replace(/\s/g, " ")).toBe("12.345,67 €");
    expect(formatCents(1550).replace(/\s/g, " ")).toBe("15,50 €");
  });
});
