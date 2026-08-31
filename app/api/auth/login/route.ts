import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePin, createSession } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const identifiant = typeof body?.identifiant === "string" ? body.identifiant.trim() : "";
  const pin = typeof body?.pin === "string" ? body.pin : "";

  if (!identifiant || !pin) {
    return NextResponse.json(
      { error: "Identifiant et code PIN requis." },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({ where: { identifiant } });
  const messageErreur = "Identifiant ou code PIN incorrect.";

  if (!user || !user.actif) {
    return NextResponse.json({ error: messageErreur }, { status: 401 });
  }

  const valide = await comparePin(pin, user.pinHash);
  if (!valide) {
    return NextResponse.json({ error: messageErreur }, { status: 401 });
  }

  await createSession(user);
  return NextResponse.json({ ok: true, role: user.role, nom: user.nom });
}
