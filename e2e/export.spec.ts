import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";

test("el panel descarga un Excel válido con los movimientos", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar todo en Excel" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^movimientos-todos-\d{4}-\d{2}-\d{2}\.xlsx$/);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(await download.path());
  expect(wb.worksheets.map((w) => w.name)).toEqual(["Movimientos", "Resumen"]);
  expect(wb.getWorksheet("Movimientos")!.rowCount).toBeGreaterThan(50);
});

test("sin sesión, la exportación redirige al login", async ({ request }) => {
  const res = await request.get("/dashboard/export?period=all", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toContain("/login");
});
