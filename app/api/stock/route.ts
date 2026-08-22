import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";

/** Liste des articles en stock (accessible aux deux rôles : la caissière en a besoin pour saisir une vente). */
export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const articles = await prisma.articleStock.findMany({
    where: { actif: true },
    orderBy: [{ categorie: "asc" }, { article: "asc" }],
  });
  return NextResponse.json({ articles });
}

/** Création d'un article de stock — réservé au Propriétaire. */
export async function POST(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const categorie = typeof body?.categorie === "string" ? body.categorie.trim() : "";
  const article = typeof body?.article === "string" ? body.article.trim() : "";
  const unite = typeof body?.unite === "string" && body.unite.trim() ? body.unite.trim() : "unité";
  const stockActuel = Number(body?.stockActuel ?? 0);
  const seuilMinimum = Number(body?.seuilMinimum ?? 0);
  const prixAchat = Number(body?.prixAchat ?? 0);
  const prixVente = Number(body?.prixVente ?? 0);

  if (!categorie || !article) {
    return NextResponse.json(
      { error: "La catégorie et le nom de l'article sont obligatoires." },
      { status: 400 },
    );
  }
  if ([stockActuel, seuilMinimum, prixAchat, prixVente].some((n) => Number.isNaN(n) || n < 0)) {
    return NextResponse.json(
      { error: "Les quantités et prix doivent être des nombres positifs." },
      { status: 400 },
    );
  }

  try {
    const created = await prisma.articleStock.create({
      data: { categorie, article, unite, stockActuel, seuilMinimum, prixAchat, prixVente },
    });
    return NextResponse.json({ article: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Un article avec ce nom existe déjà dans cette catégorie." },
      { status: 409 },
    );
  }
}
