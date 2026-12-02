import {
  ArrowDownRight,
  ArrowUpRight,
  ChartPie,
  FileSpreadsheet,
  ListChecks,
  ShieldCheck,
  LayoutDashboard,
  Target,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { googleEnabled } from "@/auth";
import { DemoSignInButton, GoogleSignInButton } from "@/components/auth-buttons";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getOptionalUser } from "@/lib/dal";
import { budgetStatus } from "@/lib/finance";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

// Datos de ejemplo solo para la vista previa de la portada (no vienen de la base de datos).
const preview = {
  incomeCents: 245000,
  expenseCents: 162840,
  budgets: [
    { name: "Comida", spentCents: 38250, limitCents: 45000, color: "bg-chart-1" },
    { name: "Transporte", spentCents: 7200, limitCents: 12000, color: "bg-chart-2" },
    { name: "Ocio", spentCents: 15600, limitCents: 15000, color: "bg-chart-5" },
  ],
};

const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ListChecks,
    title: "Movimientos",
    text: "Registra ingresos y gastos en segundos y fíltralos por mes o categoría.",
  },
  {
    icon: Target,
    title: "Presupuestos",
    text: "Define límites por categoría y recibe un aviso al llegar al 80 % y al 100 %.",
  },
  {
    icon: ChartPie,
    title: "Gráficos",
    text: "Mira en qué se va tu dinero y cómo evoluciona mes a mes.",
  },
  {
    icon: FileSpreadsheet,
    title: "Exporta a Excel",
    text: "Descarga tus movimientos con formato de moneda y una hoja de resumen.",
  },
];

export default function Home() {
  const balanceCents = preview.incomeCents - preview.expenseCents;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/80 sticky top-0 z-20 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <Suspense fallback={<LoginLink />}>
            <HeaderAuth />
          </Suspense>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="from-primary/10 pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b to-transparent"
          />
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 pt-10 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
            <div className="flex flex-col items-start gap-6">
              <Badge variant="secondary" className="gap-1.5">
                <span className="bg-primary size-1.5 rounded-full" />
                Pruébala ahora con datos de ejemplo, sin registrarte
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">
                Tus finanzas personales, <span className="text-primary">claras y bajo control</span>
              </h1>
              <p className="text-muted-foreground max-w-xl text-lg text-pretty">
                Registra ingresos y gastos, fija presupuestos por categoría y descubre en qué se va
                tu dinero cada mes.
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <DemoSignInButton size="lg" />
                <GoogleSignInButton size="lg" enabled={googleEnabled} />
              </div>
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4" aria-hidden />
                Cada usuario ve únicamente sus propios datos.
              </p>
            </div>

            <PreviewCard balanceCents={balanceCents} />
          </div>
        </section>

        {/* Funciones */}
        <section className="border-t">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-3xl font-bold tracking-tight">Todo lo que necesitas</h2>
            <p className="text-muted-foreground mt-2">
              Sin hojas de cálculo eternas ni apps llenas de anuncios.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex flex-col gap-3">
                  <div className="bg-accent text-accent-foreground flex size-11 items-center justify-center rounded-2xl">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-muted-foreground text-sm">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <Logo small />
          <p>Proyecto personal · Next.js, Prisma y PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
}

/** Lee la sesión, así que va dentro de <Suspense> (requisito de Cache Components). */
async function HeaderAuth() {
  const user = await getOptionalUser();
  if (!user) return <LoginLink />;
  return (
    <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
      <LayoutDashboard aria-hidden />
      Ir a mi panel
    </Link>
  );
}

function LoginLink() {
  return (
    <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
      Iniciar sesión
    </Link>
  );
}

function PreviewCard({ balanceCents }: { balanceCents: number }) {
  return (
    <Card className="shadow-primary/5 w-full shadow-xl" aria-label="Vista previa del panel">
      <CardHeader>
        <CardTitle className="text-muted-foreground text-sm font-medium">
          Saldo de diciembre
        </CardTitle>
        <CardAction>
          <Badge variant="outline">Ejemplo</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p className="text-4xl font-bold tracking-tight tabular-nums">
          {formatCents(balanceCents)}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Ingresos"
            cents={preview.incomeCents}
            icon={ArrowUpRight}
            tone="text-success bg-success/10"
          />
          <Stat
            label="Gastos"
            cents={preview.expenseCents}
            icon={ArrowDownRight}
            tone="text-destructive bg-destructive/10"
          />
        </div>

        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium">Presupuestos</p>
          {preview.budgets.map((b) => {
            const { percent: pct, level } = budgetStatus(b.spentCents, b.limitCents);
            const over = level === "over";
            const warn = level === "warning";
            return (
              <div key={b.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", b.color)} aria-hidden />
                    {b.name}
                  </span>
                  <span
                    className={cn(
                      "tabular-nums",
                      over
                        ? "text-destructive font-medium"
                        : warn
                          ? "font-medium text-amber-600 dark:text-amber-400"
                          : "text-muted-foreground",
                    )}
                  >
                    {formatCents(b.spentCents)} / {formatCents(b.limitCents)}
                  </span>
                </div>
                <Progress
                  value={Math.min(pct, 100)}
                  aria-label={`${b.name}: ${pct} % del presupuesto`}
                  className={cn(
                    over && "[&_[data-slot=progress-indicator]]:bg-destructive",
                    warn && "[&_[data-slot=progress-indicator]]:bg-amber-500",
                  )}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  cents,
  icon: Icon,
  tone,
}: {
  label: string;
  cents: number;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <span className={cn("flex size-8 items-center justify-center rounded-md", tone)}>
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className="truncate font-medium tabular-nums">{formatCents(cents)}</p>
      </div>
    </div>
  );
}
