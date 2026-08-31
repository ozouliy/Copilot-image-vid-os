import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { generatePin, hashPin, isValidPin } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

/**
 * Met à jour un compte caissière : activer/désactiver, renommer, changer l'identifiant,
 * ou réinitialiser le PIN (généré automatiquement ou fourni). Propriétaire uniquement.
 */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const cible = await prisma.user.findUnique({ where: { id } });
  if (!cible || cible.role !== "CAISSIERE") {
    return NextResponse.json({ error: "Compte caissière introuvable." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.nom === "string" && body.nom.trim()) data.nom = body.nom.trim();
  if (typeof body.actif === "boolean") data.actif = body.actif;

  if (typeof body.identifiant === "string" && body.identifiant.trim()) {
    const nouvelIdentifiant = body.identifiant.trim();
    if (nouvelIdentifiant !== cible.identifiant) {
      const existant = await prisma.user.findUnique({ where: { identifiant: nouvelIdentifiant } });
      if (existant) {
        return NextResponse.json({ error: "Cet identifiant est déjà utilisé." }, { status: 409 });
      }
      data.identifiant = nouvelIdentifiant;
    }
  }

  let nouveauPin: string | null = null;
  if (body.resetPin === true || typeof body.pin === "string") {
    const pinFourni = typeof body.pin === "string" ? body.pin : "";
    nouveauPin = pinFourni || generatePin();
    if (!isValidPin(nouveauPin)) {
      return NextResponse.json(
        { error: "Le code PIN doit contenir exactement 4 chiffres." },
        { status: 400 },
      );
    }
    data.pinHash = await hashPin(nouveauPin);
  }

  const updated = await prisma.user.update({ where: { id }, data });

  return NextResponse.json({
    caissiere: {
      id: updated.id,
      nom: updated.nom,
      identifiant: updated.identifiant,
      actif: updated.actif,
    },
    // Le nouveau PIN en clair n'est renvoyé qu'une seule fois, juste après réinitialisation.
    pin: nouveauPin,
  });
}
