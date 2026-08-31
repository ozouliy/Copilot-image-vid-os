import { prisma } from "@/lib/prisma";
import { CATEGORIES_ARTICLES_DEFAUT, CATEGORIES_CHARGES_DEFAUT } from "@/lib/format";

const SETTINGS_ID = "settings";

/** Récupère les paramètres de l'application, en créant la ligne par défaut si besoin. */
export async function getOrCreateSettings() {
  const existing = await prisma.settings.findUnique({ where: { id: SETTINGS_ID } });
  if (existing) return existing;

  return prisma.settings.create({
    data: {
      id: SETTINGS_ID,
      nomBar: "Mon Bar",
      objectifCaMensuel: 0,
      seuilAlerteStock: 3,
      categoriesArticles: JSON.stringify(CATEGORIES_ARTICLES_DEFAUT),
      categoriesCharges: JSON.stringify(CATEGORIES_CHARGES_DEFAUT),
    },
  });
}

export function parseCategories(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
