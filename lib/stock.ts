import { prisma } from "@/lib/prisma";
import { getOrCreateSettings } from "@/lib/settings";
import type { PrevisionArticleDTO } from "@/lib/types";

/**
 * Prévision de rupture de stock : à partir des ventes des 7 derniers jours,
 * calcule la consommation moyenne journalière de chaque article et le nombre
 * de jours de stock restant. Alerte si ce nombre passe sous le seuil configuré.
 */
export async function getPrevisionRupture(): Promise<{
  previsions: PrevisionArticleDTO[];
  seuilJours: number;
}> {
  const settings = await getOrCreateSettings();
  const seuilJours = settings.seuilAlerteStock;

  const il7Jours = new Date();
  il7Jours.setDate(il7Jours.getDate() - 7);

  const [articles, ventesRecentes] = await Promise.all([
    prisma.articleStock.findMany({ where: { actif: true } }),
    prisma.sale.groupBy({
      by: ["articleId"],
      where: { transaction: { date: { gte: il7Jours } } },
      _sum: { quantite: true },
    }),
  ]);

  const consoParArticle = new Map(ventesRecentes.map((v) => [v.articleId, v._sum.quantite ?? 0]));

  const previsions: PrevisionArticleDTO[] = articles.map((article) => {
    const quantiteVendue7j = consoParArticle.get(article.id) ?? 0;
    const consommationMoyenneJour = quantiteVendue7j / 7;
    const joursRestants =
      consommationMoyenneJour > 0 ? article.stockActuel / consommationMoyenneJour : null;

    return {
      id: article.id,
      categorie: article.categorie,
      article: article.article,
      unite: article.unite,
      stockActuel: article.stockActuel,
      consommationMoyenneJour,
      joursRestants,
      enAlerte: joursRestants !== null && joursRestants < seuilJours,
    };
  });

  previsions.sort((a, b) => {
    if (a.joursRestants === null) return 1;
    if (b.joursRestants === null) return -1;
    return a.joursRestants - b.joursRestants;
  });

  return { previsions, seuilJours };
}
