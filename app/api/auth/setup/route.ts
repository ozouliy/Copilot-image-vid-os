import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPin, isValidPin } from "@/lib/auth";
import { getOrCreateSettings } from "@/lib/settings";

/** Indique si le premier compte Propriétaire reste à créer. */
export async function GET() {
  const proprietaire = await prisma.user.findFirst({ where: { role: "PROPRIETAIRE" } });
  return NextResponse.json({ needsSetup: !proprietaire });
}

/** Crée le compte Propriétaire initial (unique) au premier lancement de l'application. */
export async function POST(request: Request) {
  const existing = await prisma.user.findFirst({ where: { role: "PROPRIETAIRE" } });
  if (existing) {
    return NextResponse.json(
      { error: "Un compte Propriétaire existe déjà." },
      { status: 409 },
    );
  }

  const body = await request.json().catch(() => null);
  const nom = typeof body?.nom === "string" ? body.nom.trim() : "";
  const identifiant = typeof body?.identifiant === "string" ? body.identifiant.trim() : "";
  const pin = body?.pin;

  if (!nom || !identifiant) {
    return NextResponse.json(
      { error: "Le nom et l'identifiant sont obligatoires." },
      { status: 400 },
    );
  }
  if (!isValidPin(pin)) {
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
    data: { nom, identifiant, pinHash, role: "PROPRIETAIRE", actif: true },
  });

  await getOrCreateSettings();
  await createSession(user);

  return NextResponse.json({ ok: true, role: user.role });
}
