import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { getClientsAvecSolde } from "@/lib/clients";

type Params = { params: Promise<{ id: string }> };

/**
 * Enregistre un remboursement (partiel ou total) d'un client sur son crédit en cours.
 * Accessible aux deux rôles : un remboursement peut être encaissé par la caissière au comptoir.
 */
export async function POST(request: Request, { params }: Params) {
  const auth = await requireSession(["CAISSIERE", "PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id: clientId } = await params;

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const montant = Number(body?.montant);
  const note = typeof body?.note === "string" && body.note.trim() ? body.note.trim() : null;

  if (!Number.isFinite(montant) || montant <= 0) {
    return NextResponse.json({ error: "Le montant doit être un nombre positif." }, { status: 400 });
  }

  await prisma.remboursement.create({ data: { clientId, montant, note } });

  const [clients] = await Promise.all([getClientsAvecSolde()]);
  const clientMisAJour = clients.find((c) => c.id === clientId);

  return NextResponse.json({ client: clientMisAJour }, { status: 201 });
}
