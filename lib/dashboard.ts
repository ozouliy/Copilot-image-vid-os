import { prisma } from "@/lib/prisma";
import { bornesMois } from "@/lib/format";
import { getOrCreateSettings } from "@/lib/settings";
import type { DashboardDTO } from "@/lib/types";

/** Calcule les indicateurs et répartitions du tableau de bord Propriétaire pour un mois donné. */
export async function getDashboardData(mois?: string): Promise<DashboardDTO> {
  const { debut, fin } = bornesMois(mois);
  const fenetreMois = { gte: debut, lt: fin };

  const [totauxMois, ventesParCategorie, ventesParMode, charges, articles, settings] = await Promise.all([
    prisma.transaction.aggregate({
      where: { date: fenetreMois },
      _sum: { caNetTotal: true },
    }),
    prisma.sale.groupBy({
      by: ["categorie"],
      where: { transaction: { date: fenetreMois } },
      _sum: { caNet: true },
    }),
    prisma.transaction.groupBy({
      by: ["modePaiement"],
      where: { date: fenetreMois },
      _sum: { caBrutTotal: true },
    }),
    prisma.expense.groupBy({
      by: ["categorie"],
      where: { date: fenetreMois },
      _sum: { montant: true },
    }),
    prisma.articleStock.findMany({ where: { actif: true } }),
    getOrCreateSettings(),
  ]);

  const caNet = totauxMois._sum.caNetTotal ?? 0;
  const chargesTotales = charges.reduce((acc, c) => acc + (c._sum.montant ?? 0), 0);
  const beneficeNet = caNet - chargesTotales;
  const articlesEnAlerte = articles.filter((a) => a.stockActuel < a.seuilMinimum).length;

  const objectifCaMensuel = settings.objectifCaMensuel;
  const progressionObjectifPct =
    objectifCaMensuel > 0 ? Math.min(100, Math.round((caNet / objectifCaMensuel) * 100)) : null;

  return {
    kpis: { caNet, chargesTotales, beneficeNet, articlesEnAlerte },
    caParCategorie: ventesParCategorie
      .map((v) => ({ categorie: v.categorie, total: v._sum.caNet ?? 0 }))
      .sort((a, b) => b.total - a.total),
    chargesParCategorie: charges
      .map((c) => ({ categorie: c.categorie, total: c._sum.montant ?? 0 }))
      .sort((a, b) => b.total - a.total),
    caParModePaiement: ventesParMode
      .map((v) => ({ mode: v.modePaiement, total: v._sum.caBrutTotal ?? 0 }))
      .sort((a, b) => b.total - a.total),
    objectifCaMensuel,
    progressionObjectifPct,
  };
}
