import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { MODES_PAIEMENT } from "@/lib/format";

const MODES_VALIDES = new Set(MODES_PAIEMENT.map((m) => m.value));

/** Liste les ventes du jour saisies par la caissière connectée (ou toutes pour le Propriétaire). */
export async function GET(request: Request) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const debutJour = new Date();
  debutJour.setHours(0, 0, 0, 0);
  const finJour = new Date();
  finJour.setHours(23, 59, 59, 999);

  const url = new URL(request.url);
  const toutesLesCaissieres = url.searchParams.get("toutes") === "1";

  const ventes = await prisma.sale.findMany({
    where: {
      date: { gte: debutJour, lte: finJour },
      ...(session.role === "CAISSIERE" || !toutesLesCaissieres
        ? { caissiereId: session.userId }
        : {}),
    },
    include: { article: true, caissiere: { select: { nom: true } } },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ ventes });
}

/** Enregistre une vente et décrémente automatiquement le stock de l'article vendu. */
export async function POST(request: Request) {
  const auth = await requireSession(["CAISSIERE", "PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const body = await request.json().catch(() => null);
  const articleId = typeof body?.articleId === "string" ? body.articleId : "";
  const quantite = Number(body?.quantite);
  const prixUnitaire = Number(body?.prixUnitaire);
  const modePaiement = typeof body?.modePaiement === "string" ? body.modePaiement : "";

  if (!articleId || !MODES_VALIDES.has(modePaiement as never)) {
    return NextResponse.json({ error: "Article et mode de paiement requis." }, { status: 400 });
  }
  if (!Number.isFinite(quantite) || quantite <= 0) {
    return NextResponse.json({ error: "La quantité doit être un nombre positif." }, { status: 400 });
  }
  if (!Number.isFinite(prixUnitaire) || prixUnitaire < 0) {
    return NextResponse.json({ error: "Le prix unitaire doit être un nombre positif." }, { status: 400 });
  }

  const article = await prisma.articleStock.findUnique({ where: { id: articleId } });
  if (!article || !article.actif) {
    return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
  }

  const caBrut = quantite * prixUnitaire;
  // CA net = chiffre d'affaires net du coût d'achat des articles vendus (marge brute réalisée).
  const caNet = caBrut - quantite * article.prixAchat;

  const [vente] = await prisma.$transaction([
    prisma.sale.create({
      data: {
        caissiereId: session.userId,
        articleId: article.id,
        categorie: article.categorie,
        quantite,
        prixUnitaire,
        modePaiement: modePaiement as never,
        caBrut,
        caNet,
      },
      include: { article: true },
    }),
    prisma.articleStock.update({
      where: { id: article.id },
      data: { stockActuel: { decrement: quantite } },
    }),
  ]);

  return NextResponse.json({ vente }, { status: 201 });
}
