import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";

type Params = { params: Promise<{ id: string }> };

/** Modifie un client (nom, téléphone, activation) — Propriétaire uniquement. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.nom === "string" && body.nom.trim()) data.nom = body.nom.trim();
  if (typeof body.telephone === "string") data.telephone = body.telephone.trim() || null;
  if (typeof body.actif === "boolean") data.actif = body.actif;

  try {
    const client = await prisma.client.update({ where: { id }, data });
    return NextResponse.json({ client });
  } catch {
    return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
  }
}
