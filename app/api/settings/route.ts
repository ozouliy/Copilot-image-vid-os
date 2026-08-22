import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth-guard";
import { getOrCreateSettings, parseCategories } from "@/lib/settings";

function serialize(settings: Awaited<ReturnType<typeof getOrCreateSettings>>) {
  return {
    nomBar: settings.nomBar,
    objectifCaMensuel: settings.objectifCaMensuel,
    seuilAlerteStock: settings.seuilAlerteStock,
    categoriesArticles: parseCategories(settings.categoriesArticles),
    categoriesCharges: parseCategories(settings.categoriesCharges),
  };
}

/** Récupère les paramètres de l'application (accessible aux deux rôles en lecture). */
export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const settings = await getOrCreateSettings();
  return NextResponse.json({ settings: serialize(settings) });
}

/** Met à jour les paramètres — Propriétaire uniquement. */
export async function PATCH(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.nomBar === "string" && body.nomBar.trim()) data.nomBar = body.nomBar.trim();
  if (body.objectifCaMensuel !== undefined) {
    const v = Number(body.objectifCaMensuel);
    if (Number.isNaN(v) || v < 0) {
      return NextResponse.json({ error: "Objectif de CA invalide." }, { status: 400 });
    }
    data.objectifCaMensuel = v;
  }
  if (body.seuilAlerteStock !== undefined) {
    const v = Number(body.seuilAlerteStock);
    if (Number.isNaN(v) || v < 0) {
      return NextResponse.json({ error: "Seuil d'alerte invalide." }, { status: 400 });
    }
    data.seuilAlerteStock = v;
  }
  if (Array.isArray(body.categoriesArticles)) {
    data.categoriesArticles = JSON.stringify(
      body.categoriesArticles.filter((c: unknown) => typeof c === "string" && c.trim()),
    );
  }
  if (Array.isArray(body.categoriesCharges)) {
    data.categoriesCharges = JSON.stringify(
      body.categoriesCharges.filter((c: unknown) => typeof c === "string" && c.trim()),
    );
  }

  await getOrCreateSettings();
  const updated = await prisma.settings.update({ where: { id: "settings" }, data });
  return NextResponse.json({ settings: serialize(updated) });
}
