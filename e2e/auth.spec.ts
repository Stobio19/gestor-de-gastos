import { expect, test } from "@playwright/test";

// Requiere la cuenta demo con datos ficticios: npm run db:seed

test("la portada lleva al panel con un clic en 'Probar la demo'", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar la demo" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Hola, Usuario Demo" })).toBeVisible();
  await expect(page.getByText("Movimientos recientes")).toBeVisible();
  await expect(page.getByText("Saldo del mes")).toBeVisible();
});

test("con sesión iniciada, la portada ofrece volver al panel", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/");
  await page.getByRole("link", { name: "Ir a mi panel" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("'Cerrar sesión' vuelve a la portada y protege el panel", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Iniciar sesión" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
});

test("'Iniciar sesión' abre el login y la demo entra desde ahí", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Bienvenido")).toBeVisible();

  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("el login muestra un aviso claro cuando falla", async ({ page }) => {
  await page.goto("/login?error=demo");
  await expect(
    page.getByRole("alert").filter({ hasText: "No se encontró la cuenta demo" }),
  ).toBeVisible();
});

test("no permite redirigir a webs externas tras el login", async ({ page }) => {
  await page.goto("/login?callbackUrl=https://example.com");
  await page.getByRole("button", { name: "Probar la demo" }).click();
  await expect(page).toHaveURL(/localhost:3000\/dashboard$/);
});
