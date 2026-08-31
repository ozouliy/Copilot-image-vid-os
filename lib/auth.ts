import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { Role } from "@/app/generated/prisma/client";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/session-token";

export { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken, type SessionPayload };

/** Hache un code PIN à 4 chiffres avec bcrypt. */
export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

/** Compare un code PIN en clair avec son hash bcrypt. */
export async function comparePin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

/** Vérifie qu'une chaîne est bien un code PIN à 4 chiffres. */
export function isValidPin(pin: unknown): pin is string {
  return typeof pin === "string" && /^\d{4}$/.test(pin);
}

/** Génère un code PIN aléatoire à 4 chiffres. */
export function generatePin(): string {
  return String(crypto.randomInt(0, 10000)).padStart(4, "0");
}

/** Crée la session (cookie httpOnly signé) pour l'utilisateur qui vient de se connecter. */
export async function createSession(user: {
  id: string;
  identifiant: string;
  nom: string;
  role: Role;
}) {
  const payload: SessionPayload = {
    userId: user.id,
    identifiant: user.identifiant,
    nom: user.nom,
    role: user.role,
    exp: Date.now() + SESSION_DURATION_MS,
  };
  const token = signSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });
}

/** Supprime le cookie de session (déconnexion). */
export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

/** Lit et vérifie la session courante côté serveur (Server Components, Route Handlers). */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
}
