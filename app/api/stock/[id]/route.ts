import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";

type Params = { params: Promise<{ id: string }> };

/** Mise à jour d'un article (infos, prix, seuils, ou désactivation) — Propriétaire uniquement. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.categorie === "string" && body.categorie.trim()) data.categorie = body.categorie.trim();
  if (typeof body.article === "string" && body.article.trim()) data.article = body.article.trim();
  if (typeof body.unite === "string" && body.unite.trim()) data.unite = body.unite.trim();
  if (body.stockActuel !== undefined) data.stockActuel = Number(body.stockActuel);
  if (body.seuilMinimum !== undefined) data.seuilMinimum = Number(body.seuilMinimum);
  if (body.prixAchat !== undefined) data.prixAchat = Number(body.prixAchat);
  if (body.prixVente !== undefined) data.prixVente = Number(body.prixVente);
  if (typeof body.actif === "boolean") data.actif = body.actif;

  for (const cle of ["stockActuel", "seuilMinimum", "prixAchat", "prixVente"] as const) {
    if (data[cle] !== undefined && (Number.isNaN(data[cle]) || (data[cle] as number) < 0)) {
      return NextResponse.json({ error: "Valeur numérique invalide." }, { status: 400 });
    }
  }

  try {
    const updated = await prisma.articleStock.update({ where: { id }, data });
    return NextResponse.json({ article: updated });
  } catch {
    return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
  }
}

/** Suppression d'un article. Si des ventes y font référence, il est simplement désactivé. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  try {
    await prisma.articleStock.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    // Probablement une contrainte de clé étrangère (des ventes existent) : on désactive au lieu de supprimer.
    try {
      await prisma.articleStock.update({ where: { id }, data: { actif: false } });
      return NextResponse.json({ ok: true, desactive: true });
    } catch {
      return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    }
  }
}
