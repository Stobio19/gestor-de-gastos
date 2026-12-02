import "dotenv/config";
import { defineConfig } from "prisma/config";

// La CLI de Prisma (migraciones) usa la conexión directa de Neon (sin pooler).
// La app en tiempo de ejecución usa DATABASE_URL (con pooler) en src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
