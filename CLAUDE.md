# Gestor de gastos personales

## Stack

Next.js (App Router) + TypeScript, Server Actions, Tailwind + shadcn/ui + lucide-react,
Prisma + PostgreSQL (Neon), Auth.js (Google + cuenta demo), React Hook Form + Zod,
Recharts, date-fns (locale es), ExcelJS, Vitest, Playwright, ESLint + Prettier.

## Comandos

- Desarrollo: npm run dev
- Pruebas: npm run test
- E2E: npx playwright test
- Tipos: npm run typecheck
- Lint: npm run lint

## Modelo de datos

User (Auth.js) · Category (nombre, color, ícono, tipo, userId) ·
Transaction (tipo, amountCents, fecha, descripción, categoryId, userId) ·
Budget (categoryId, mes, limitCents) · RecurringTransaction (fase 3).

## Reglas

- Montos SIEMPRE en centavos (enteros, `Int`). Nunca usar float para dinero.
- Toda consulta a la base de datos debe filtrar por el userId de la sesión.
- Validar con Zod toda entrada del usuario en el servidor, no solo en el cliente.
- La interfaz va en español; el código (variables, funciones) en inglés.
- No leer, crear ni modificar archivos .env; usar .env.example con valores de ejemplo.
- Después de cada función nueva: escribir pruebas y ejecutar lint + tipos.

@AGENTS.md
