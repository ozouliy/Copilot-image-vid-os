import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { MODES_PAIEMENT } from "@/lib/format";

const MODES_VALIDES = new Set(MODES_PAIEMENT.map((m) => m.value));

const INCLUDE_TRANSACTION = {
  lignes: { include: { article: { select: { id: true, article: true, unite: true } } } },
  caissiere: { select: { nom: true } },
  client: { select: { id: true, nom: true } },
} as const;

/** Liste les ventes (paniers) du jour de la caissière connectée (ou de toutes si ?toutes=1, Propriétaire). */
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

  const ventes = await prisma.transaction.findMany({
    where: {
      date: { gte: debutJour, lte: finJour },
      ...(session.role === "CAISSIERE" || !toutesLesCaissieres
        ? { caissiereId: session.userId }
        : {}),
    },
    include: INCLUDE_TRANSACTION,
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ ventes });
}

interface LigneEntree {
  articleId: string;
  quantite: number;
  prixUnitaire: number;
}

/**
 * Enregistre une vente (panier d'une ou plusieurs lignes), réglée en une fois avec un seul
 * mode de paiement, et décrémente automatiquement le stock de chaque article vendu.
 */
export async function POST(request: Request) {
  const auth = await requireSession(["CAISSIERE", "PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const body = await request.json().catch(() => null);
  const lignesBrutes = Array.isArray(body?.lignes) ? body.lignes : [];
  const modePaiement = typeof body?.modePaiement === "string" ? body.modePaiement : "";
  const clientId = typeof body?.clientId === "string" && body.clientId ? body.clientId : null;

  if (!MODES_VALIDES.has(modePaiement as never)) {
    return NextResponse.json({ error: "Mode de paiement invalide." }, { status: 400 });
  }
  if (lignesBrutes.length === 0) {
    return NextResponse.json({ error: "Le panier est vide." }, { status: 400 });
  }
  if (modePaiement === "CREDIT_CLIENT" && !clientId) {
    return NextResponse.json(
      { error: "Un client est requis pour une vente à crédit." },
      { status: 400 },
    );
  }

  const lignes: LigneEntree[] = [];
  for (const l of lignesBrutes) {
    const articleId = typeof l?.articleId === "string" ? l.articleId : "";
    const quantite = Number(l?.quantite);
    const prixUnitaire = Number(l?.prixUnitaire);
    if (!articleId || !Number.isFinite(quantite) || quantite <= 0) {
      return NextResponse.json({ error: "Ligne de panier invalide (article/quantité)." }, { status: 400 });
    }
    if (!Number.isFinite(prixUnitaire) || prixUnitaire < 0) {
      return NextResponse.json({ error: "Prix unitaire invalide." }, { status: 400 });
    }
    lignes.push({ articleId, quantite, prixUnitaire });
  }

  const articleIds = [...new Set(lignes.map((l) => l.articleId))];
  const articles = await prisma.articleStock.findMany({ where: { id: { in: articleIds } } });
  const articleParId = new Map(articles.map((a) => [a.id, a]));

  for (const id of articleIds) {
    const article = articleParId.get(id);
    if (!article || !article.actif) {
      return NextResponse.json({ error: "Un des articles du panier est introuvable." }, { status: 404 });
    }
  }

  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client || !client.actif) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }
  }

  const lignesCalculees = lignes.map((l) => {
    const article = articleParId.get(l.articleId)!;
    const caBrut = l.quantite * l.prixUnitaire;
    // CA net = CA brut net du coût d'achat des articles vendus (marge brute réalisée).
    const caNet = caBrut - l.quantite * article.prixAchat;
    return { ...l, article, caBrut, caNet };
  });

  const caBrutTotal = lignesCalculees.reduce((acc, l) => acc + l.caBrut, 0);
  const caNetTotal = lignesCalculees.reduce((acc, l) => acc + l.caNet, 0);

  const transaction = await prisma.$transaction(async (tx) => {
    const creee = await tx.transaction.create({
      data: {
        caissiereId: session.userId,
        modePaiement: modePaiement as never,
        clientId,
        caBrutTotal,
        caNetTotal,
        lignes: {
          create: lignesCalculees.map((l) => ({
            articleId: l.articleId,
            categorie: l.article.categorie,
            quantite: l.quantite,
            prixUnitaire: l.prixUnitaire,
            caBrut: l.caBrut,
            caNet: l.caNet,
          })),
        },
      },
      include: INCLUDE_TRANSACTION,
    });

    for (const l of lignesCalculees) {
      await tx.articleStock.update({
        where: { id: l.articleId },
        data: { stockActuel: { decrement: l.quantite } },
      });
    }

    return creee;
  });

  return NextResponse.json({ vente: transaction }, { status: 201 });
}
