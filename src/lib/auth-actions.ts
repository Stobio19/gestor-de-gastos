"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";

/** Solo se aceptan rutas internas para evitar redirecciones abiertas (?callbackUrl=https://malo). */
function safeCallback(formData: FormData): string {
  const value = formData.get("callbackUrl");
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/dashboard";
}

export async function signInWithDemo(formData: FormData) {
  try {
    await signIn("demo", { redirectTo: safeCallback(formData) });
  } catch (error) {
    // signIn lanza una redirección cuando va bien: solo atrapamos errores de Auth.js.
    if (error instanceof AuthError) redirect("/login?error=demo");
    throw error;
  }
}

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safeCallback(formData) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
