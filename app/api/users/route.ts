import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { generatePin, hashPin, isValidPin } from "@/lib/auth";

/** Liste des comptes caissières — Propriétaire uniquement. */
export async function GET() {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const caissieres = await prisma.user.findMany({
    where: { role: "CAISSIERE" },
    orderBy: { nom: "asc" },
    select: { id: true, nom: true, identifiant: true, actif: true, createdAt: true },
  });

  return NextResponse.json({ caissieres });
}

/** Crée un compte caissière. Si aucun PIN n'est fourni, un PIN à 4 chiffres est généré. */
export async function POST(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const nom = typeof body?.nom === "string" ? body.nom.trim() : "";
  const identifiant = typeof body?.identifiant === "string" ? body.identifiant.trim() : "";
  let pin = typeof body?.pin === "string" ? body.pin : "";

  if (!nom || !identifiant) {
    return NextResponse.json(
      { error: "Le nom et l'identifiant sont obligatoires." },
      { status: 400 },
    );
  }

  if (!pin) {
    pin = generatePin();
  } else if (!isValidPin(pin)) {
    return NextResponse.json(
      { error: "Le code PIN doit contenir exactement 4 chiffres." },
      { status: 400 },
    );
  }

  const identifiantExistant = await prisma.user.findUnique({ where: { identifiant } });
  if (identifiantExistant) {
    return NextResponse.json({ error: "Cet identifiant est déjà utilisé." }, { status: 409 });
  }

  const pinHash = await hashPin(pin);
  const user = await prisma.user.create({
    data: { nom, identifiant, pinHash, role: "CAISSIERE", actif: true },
  });

  // Le PIN en clair n'est renvoyé qu'à la création : il n'est jamais stocké ni récupérable ensuite.
  return NextResponse.json(
    { caissiere: { id: user.id, nom: user.nom, identifiant: user.identifiant, actif: user.actif }, pin },
    { status: 201 },
  );
}
