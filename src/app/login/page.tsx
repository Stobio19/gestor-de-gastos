import { AlertCircle, ShieldCheck } from "lucide-react";
import { Suspense } from "react";
import { googleEnabled } from "@/auth";
import { DemoSignInButton, GoogleSignInButton } from "@/components/auth-buttons";
import { Logo } from "@/components/logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Iniciar sesión · Gestor de gastos" };

const ERRORS: Record<string, string> = {
  demo: "No se encontró la cuenta demo. Ejecuta npm run db:seed y vuelve a intentarlo.",
  OAuthAccountNotLinked: "Ese correo ya está asociado a otro método de inicio de sesión.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="from-primary/10 flex flex-1 flex-col items-center justify-center gap-8 bg-gradient-to-b to-transparent px-6 py-16">
      <Logo />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Bienvenido</CardTitle>
          <CardDescription>
            Entra con tu cuenta de Google o explora la app con datos de ejemplo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<LoginOptions />}>
            <LoginOptionsFromParams searchParams={searchParams} />
          </Suspense>
        </CardContent>
        <CardFooter className="text-muted-foreground gap-2 text-xs">
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          La cuenta demo usa solo datos inventados y la comparten todos los visitantes.
        </CardFooter>
      </Card>
    </main>
  );
}

async function LoginOptionsFromParams({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const error = first(params.error);
  return (
    <LoginOptions
      callbackUrl={first(params.callbackUrl)}
      error={
        error ? (ERRORS[error] ?? "No se pudo iniciar sesión. Inténtalo de nuevo.") : undefined
      }
    />
  );
}

function LoginOptions({ callbackUrl, error }: { callbackUrl?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p
          role="alert"
          className="bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg p-3 text-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <DemoSignInButton callbackUrl={callbackUrl} size="lg" />
      <div className="text-muted-foreground flex items-center gap-3 text-xs">
        <span className="bg-border h-px flex-1" />o<span className="bg-border h-px flex-1" />
      </div>
      <GoogleSignInButton callbackUrl={callbackUrl} size="lg" enabled={googleEnabled} />
      {!googleEnabled && (
        <p className="text-muted-foreground text-center text-xs">
          El acceso con Google se activará en cuanto esté configurado.
        </p>
      )}
    </div>
  );
}
