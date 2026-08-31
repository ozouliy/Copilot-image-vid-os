import crypto from "crypto";
import type { Role } from "@/app/generated/prisma/client";

// Fonctions pures de signature/vérification de session (aucune dépendance à next/headers),
// utilisables aussi bien dans les Route Handlers que dans proxy.ts.

export const SESSION_COOKIE_NAME = "bar_session";
export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours

const SECRET = process.env.SESSION_SECRET || "dev-secret-a-changer-en-production";

export interface SessionPayload {
  userId: string;
  identifiant: string;
  nom: string;
  role: Role;
  exp: number;
}

function base64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function sign(data: string) {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

/** Fabrique un jeton signé (HMAC-SHA256) encodant la session, sans dépendance JWT externe. */
export function signSessionToken(payload: SessionPayload): string {
  const data = base64url(JSON.stringify(payload));
  return `${data}.${sign(data)}`;
}

/** Vérifie la signature du jeton et son expiration, renvoie la charge utile ou null. */
export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, signature] = parts;
  const expected = sign(data);

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
