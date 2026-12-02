import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";

/**
 * Lee la sesión en tiempo de petición. `connection()` avisa a Next (Cache Components)
 * de que esto depende de la request: Auth.js usa crypto/cookies y no se puede prerenderizar.
 */
async function readSession() {
  await connection();
  return auth();
}

/** Capa de acceso: única forma de obtener el usuario actual en el servidor. */
export async function getCurrentUser() {
  const session = await readSession();
  const id = session?.user?.id;
  if (!id) redirect("/login");
  return { id, name: session.user?.name ?? "Usuario" };
}

/** Igual que getCurrentUser pero sin redirigir (para la portada). */
export async function getOptionalUser() {
  const session = await readSession();
  return session?.user?.id ? { id: session.user.id, name: session.user.name ?? "Usuario" } : null;
}
