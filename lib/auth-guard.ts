import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "@/lib/auth";
import type { Role } from "@/app/generated/prisma/client";

type GuardResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Vérifie la session pour un Route Handler. Si `roles` est fourni, la session
 * doit en plus avoir l'un de ces rôles. Renvoie soit la session, soit une
 * réponse d'erreur prête à être renvoyée par le handler appelant.
 */
export async function requireSession(roles?: Role[]): Promise<GuardResult> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Non authentifié." }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(session.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Accès refusé." }, { status: 403 }),
    };
  }
  return { ok: true, session };
}
