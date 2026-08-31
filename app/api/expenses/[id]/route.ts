import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";

type Params = { params: Promise<{ id: string }> };

/** Supprime une charge — Propriétaire uniquement. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  try {
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Charge introuvable." }, { status: 404 });
  }
}
