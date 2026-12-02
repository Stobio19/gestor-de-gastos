import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { db } from "@/lib/db";
import { DEMO_USER } from "@/lib/demo-data";

/** Google solo se activa cuando hay credenciales reales en .env (no las de .env.example). */
export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID &&
  process.env.AUTH_GOOGLE_SECRET &&
  !process.env.AUTH_GOOGLE_ID.startsWith("tu-client-id"),
);

const providers: Provider[] = [
  // Cuenta demo: entra sin contraseña al usuario con datos ficticios (npm run db:seed).
  Credentials({
    id: "demo",
    name: "Cuenta demo",
    credentials: {},
    async authorize() {
      const user = await db.user.findUnique({ where: { email: DEMO_USER.email } });
      return user ? { id: user.id, name: user.name, email: user.email } : null;
    },
  }),
];
if (googleEnabled) providers.push(Google);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  // Credentials exige sesiones JWT (cookie firmada y cifrada con AUTH_SECRET).
  session: { strategy: "jwt" },
  providers,
  pages: { signIn: "/login" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
