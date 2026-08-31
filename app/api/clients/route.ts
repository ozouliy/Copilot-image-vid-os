import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { getClientsAvecSolde } from "@/lib/clients";

/**
 * Liste des clients avec leur solde dû. Accessible aux deux rôles : la caissière en a
 * besoin pour choisir/créer un client au moment d'une vente à crédit.
 */
export async function GET(request: Request) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const actifsSeulement = url.searchParams.get("actifs") === "1";
  const clients = await getClientsAvecSolde({ actifsSeulement });
  return NextResponse.json({ clients });
}

/** Crée un client. Accessible aux deux rôles (création à la volée pendant une vente à crédit). */
export async function POST(request: Request) {
  const auth = await requireSession(["CAISSIERE", "PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const nom = typeof body?.nom === "string" ? body.nom.trim() : "";
  const telephone = typeof body?.telephone === "string" && body.telephone.trim() ? body.telephone.trim() : null;

  if (!nom) {
    return NextResponse.json({ error: "Le nom du client est obligatoire." }, { status: 400 });
  }

  const client = await prisma.client.create({ data: { nom, telephone } });
  return NextResponse.json({ client: { ...client, soldeDu: 0 } }, { status: 201 });
}
