import { NextResponse, type NextRequest } from "next/server";

/**
 * Comprobación optimista: si no hay cookie de sesión, redirige al login antes de renderizar.
 * La verificación real (firma y caducidad) se hace en el servidor con getCurrentUser().
 */
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function proxy(request: NextRequest) {
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// Rutas privadas. Todo lo demás (portada, login, /api/auth, estáticos) es público.
export const config = {
  matcher: ["/dashboard/:path*"],
};
