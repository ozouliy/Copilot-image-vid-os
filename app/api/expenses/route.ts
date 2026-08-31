import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { bornesMois } from "@/lib/format";

/** Liste des charges, filtrable par mois (?mois=YYYY-MM) — Propriétaire uniquement. */
export async function GET(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const mois = url.searchParams.get("mois") ?? undefined;
  const { debut, fin } = bornesMois(mois);

  const charges = await prisma.expense.findMany({
    where: { date: { gte: debut, lt: fin } },
    orderBy: { date: "desc" },
  });

  return NextResponse.json({ charges });
}

/** Ajoute une charge — Propriétaire uniquement. */
export async function POST(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const categorie = typeof body?.categorie === "string" ? body.categorie.trim() : "";
  const libelle = typeof body?.libelle === "string" ? body.libelle.trim() : "";
  const montant = Number(body?.montant);
  const date = typeof body?.date === "string" && body.date ? new Date(body.date) : new Date();

  if (!categorie || !libelle) {
    return NextResponse.json(
      { error: "La catégorie et le libellé sont obligatoires." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(montant) || montant <= 0) {
    return NextResponse.json({ error: "Le montant doit être un nombre positif." }, { status: 400 });
  }

  const charge = await prisma.expense.create({ data: { categorie, libelle, montant, date } });
  return NextResponse.json({ charge }, { status: 201 });
}
