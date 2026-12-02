import {
  ArrowDownRight,
  ArrowUpRight,
  FileSpreadsheet,
  Scale,
  type LucideIcon,
} from "lucide-react";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth-buttons";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getDashboardData } from "@/lib/data";
import { formatDay, formatMonth } from "@/lib/format";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Panel · Gestor de gastos" };

type Data = Awaited<ReturnType<typeof getDashboardData>>;

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/80 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Logo href="/dashboard" />
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </main>
    </div>
  );
}

async function Dashboard() {
  const data = await getDashboardData();
  const monthName = formatMonth(data.month);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hola, {data.user.name}</h1>
          <p className="text-muted-foreground">Así van tus finanzas en {monthName}.</p>
        </div>
        <ExportButtons monthName={monthName} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Saldo del mes"
          cents={data.summary.balanceCents}
          icon={Scale}
          tone={
            data.summary.balanceCents < 0
              ? "text-destructive bg-destructive/10"
              : "text-primary bg-primary/10"
          }
        />
        <StatCard
          label="Ingresos"
          cents={data.summary.incomeCents}
          icon={ArrowUpRight}
          tone="text-success bg-success/10"
        />
        <StatCard
          label="Gastos"
          cents={data.summary.expenseCents}
          icon={ArrowDownRight}
          tone="text-destructive bg-destructive/10"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TrendCard trend={data.trend} />
        <BudgetsCard budgets={data.budgets} monthName={monthName} />
        <CategoriesCard items={data.byCategory} monthName={monthName} />
        <RecentCard items={data.recent} />
      </div>
    </div>
  );
}

/** Enlaces de descarga normales (<a download>): el navegador guarda el .xlsx directamente. */
function ExportButtons({ monthName }: { monthName: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Descargar Excel">
      <a
        href="/dashboard/export?period=month"
        download
        className={buttonVariants({ variant: "outline" })}
      >
        <FileSpreadsheet aria-hidden />
        Excel de {monthName}
      </a>
      <a href="/dashboard/export?period=all" download className={buttonVariants()}>
        <FileSpreadsheet aria-hidden />
        Descargar todo en Excel
      </a>
    </div>
  );
}

function StatCard({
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
    <Card>
      <CardContent className="flex items-center gap-4">
        <span className={cn("flex size-11 items-center justify-center rounded-2xl", tone)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-muted-foreground text-sm">{label}</p>
          <p className="text-2xl font-bold tracking-tight tabular-nums">{formatCents(cents)}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TrendCard({ trend }: { trend: Data["trend"] }) {
  const max = Math.max(1, ...trend.flatMap((m) => [m.incomeCents, m.expenseCents]));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimos 6 meses</CardTitle>
        <CardDescription className="flex gap-4">
          <Legend className="bg-chart-1" label="Ingresos" />
          <Legend className="bg-chart-5" label="Gastos" />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex h-48 items-end gap-3">
          {trend.map((m) => (
            <div key={m.month} className="flex h-full flex-1 flex-col items-center gap-2">
              <div
                className="flex w-full flex-1 items-end justify-center gap-1"
                title={`${formatMonth(m.month)}: ingresos ${formatCents(m.incomeCents)}, gastos ${formatCents(m.expenseCents)}`}
              >
                <div
                  className="bg-chart-1 w-full max-w-5 rounded-t-sm"
                  style={{ height: `${(m.incomeCents / max) * 100}%` }}
                />
                <div
                  className="bg-chart-5 w-full max-w-5 rounded-t-sm"
                  style={{ height: `${(m.expenseCents / max) * 100}%` }}
                />
              </div>
              <span className="text-muted-foreground text-xs capitalize">
                {formatMonth(m.month, true)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} aria-hidden />
      {label}
    </span>
  );
}

function BudgetsCard({ budgets, monthName }: { budgets: Data["budgets"]; monthName: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Presupuestos</CardTitle>
        <CardDescription>Límites por categoría en {monthName}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {budgets.length === 0 && <Empty text="Todavía no tienes presupuestos este mes." />}
        {budgets.map((b) => (
          <div key={b.id} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2">
                <Dot color={b.category?.color} />
                {b.category?.name}
                {b.level === "warning" && (
                  <Badge variant="outline" className="border-amber-500/40 text-amber-600">
                    {b.percent} %
                  </Badge>
                )}
                {b.level === "over" && <Badge variant="destructive">Excedido</Badge>}
              </span>
              <span
                className={cn(
                  "tabular-nums",
                  b.level === "over" ? "text-destructive font-medium" : "text-muted-foreground",
                )}
              >
                {formatCents(b.spentCents)} / {formatCents(b.limitCents)}
              </span>
            </div>
            <Progress
              value={Math.min(b.percent, 100)}
              aria-label={`${b.category?.name}: ${b.percent} % del presupuesto`}
              className={cn(
                b.level === "over" && "[&_[data-slot=progress-indicator]]:bg-destructive",
                b.level === "warning" && "[&_[data-slot=progress-indicator]]:bg-amber-500",
              )}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function CategoriesCard({ items, monthName }: { items: Data["byCategory"]; monthName: string }) {
  const total = items.reduce((a, c) => a + c.totalCents, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gastos por categoría</CardTitle>
        <CardDescription>En qué se fue tu dinero en {monthName}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.length === 0 && <Empty text="Sin gastos este mes por ahora." />}
        {items.map((c) => (
          <div key={c.categoryId} className="flex flex-col gap-1">
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-2">
                <Dot color={c.category?.color} />
                {c.category?.name}
              </span>
              <span className="tabular-nums">{formatCents(c.totalCents)}</span>
            </div>
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(c.totalCents / total) * 100}%`,
                  backgroundColor: c.category?.color,
                }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function RecentCard({ items }: { items: Data["recent"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Movimientos recientes</CardTitle>
        <CardDescription>Los últimos 8 registros</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 && <Empty text="Aún no has registrado movimientos." />}
        <ul className="divide-y">
          {items.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <Dot color={t.category?.color} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.description ?? t.category?.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {t.category?.name} · {formatDay(t.date)}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 font-medium tabular-nums",
                  t.type === "INCOME" ? "text-success" : "text-foreground",
                )}
              >
                {t.type === "INCOME" ? "+" : "−"}
                {formatCents(t.amountCents)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function Dot({ color }: { color?: string }) {
  return (
    <span
      className="size-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: color ?? "var(--muted-foreground)" }}
      aria-hidden
    />
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-muted-foreground py-6 text-center text-sm">{text}</p>;
}

function DashboardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-label="Cargando panel">
      <div className="bg-muted h-12 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-muted h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-muted h-64 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
