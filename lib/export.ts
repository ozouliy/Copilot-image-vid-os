import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { bornesMois, labelModePaiement } from "@/lib/format";
import { getDashboardData } from "@/lib/dashboard";

const FORMAT_FCFA = '#,##0" FCFA"';
const FORMAT_DATE = "dd/mm/yyyy";
const FORMAT_HEURE = "hh:mm";

function styleEntete(feuille: ExcelJS.Worksheet) {
  const ligne = feuille.getRow(1);
  ligne.font = { bold: true, color: { argb: "FFFFFFFF" } };
  ligne.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2E7D32" } };
  ligne.alignment = { vertical: "middle" };
}

/**
 * Construit un classeur Excel prêt pour la comptabilité : résumé du mois, ventes détaillées,
 * charges du mois et état du stock actuel.
 */
export async function buildExportWorkbook(mois?: string): Promise<ExcelJS.Workbook> {
  const { debut, fin } = bornesMois(mois);
  const fenetreMois = { gte: debut, lt: fin };

  const [lignesVente, charges, articles, dashboard] = await Promise.all([
    prisma.sale.findMany({
      where: { transaction: { date: fenetreMois } },
      include: {
        article: { select: { article: true, unite: true } },
        transaction: {
          select: {
            date: true,
            modePaiement: true,
            caissiere: { select: { nom: true } },
            client: { select: { nom: true } },
          },
        },
      },
      orderBy: { transaction: { date: "asc" } },
    }),
    prisma.expense.findMany({ where: { date: fenetreMois }, orderBy: { date: "asc" } }),
    prisma.articleStock.findMany({ where: { actif: true }, orderBy: [{ categorie: "asc" }, { article: "asc" } ] }),
    getDashboardData(mois),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Gestion Bar";
  workbook.created = new Date();

  // --- Résumé ---
  const resume = workbook.addWorksheet("Résumé");
  resume.columns = [
    { header: "Indicateur", key: "indicateur", width: 30 },
    { header: "Valeur", key: "valeur", width: 20 },
  ];
  styleEntete(resume);
  resume.addRows([
    { indicateur: "CA net du mois", valeur: dashboard.kpis.caNet },
    { indicateur: "Charges totales du mois", valeur: dashboard.kpis.chargesTotales },
    { indicateur: "Bénéfice net du mois", valeur: dashboard.kpis.beneficeNet },
    { indicateur: "Articles en alerte stock", valeur: dashboard.kpis.articlesEnAlerte },
    { indicateur: "Objectif de CA mensuel", valeur: dashboard.objectifCaMensuel },
  ]);
  resume.getColumn("valeur").numFmt = FORMAT_FCFA;
  resume.getCell("B6").numFmt = "0";

  // --- Ventes ---
  const feuilleVentes = workbook.addWorksheet("Ventes");
  feuilleVentes.columns = [
    { header: "Date", key: "date", width: 12 },
    { header: "Heure", key: "heure", width: 10 },
    { header: "Caissière", key: "caissiere", width: 18 },
    { header: "Catégorie", key: "categorie", width: 16 },
    { header: "Article", key: "article", width: 22 },
    { header: "Quantité", key: "quantite", width: 10 },
    { header: "Prix unitaire", key: "prixUnitaire", width: 14 },
    { header: "CA brut", key: "caBrut", width: 14 },
    { header: "CA net", key: "caNet", width: 14 },
    { header: "Mode de paiement", key: "mode", width: 16 },
    { header: "Client (crédit)", key: "client", width: 18 },
  ];
  styleEntete(feuilleVentes);
  for (const l of lignesVente) {
    feuilleVentes.addRow({
      date: l.transaction.date,
      heure: l.transaction.date,
      caissiere: l.transaction.caissiere.nom,
      categorie: l.categorie,
      article: l.article.article,
      quantite: l.quantite,
      prixUnitaire: l.prixUnitaire,
      caBrut: l.caBrut,
      caNet: l.caNet,
      mode: labelModePaiement(l.transaction.modePaiement),
      client: l.transaction.client?.nom ?? "",
    });
  }
  feuilleVentes.getColumn("date").numFmt = FORMAT_DATE;
  feuilleVentes.getColumn("heure").numFmt = FORMAT_HEURE;
  feuilleVentes.getColumn("prixUnitaire").numFmt = FORMAT_FCFA;
  feuilleVentes.getColumn("caBrut").numFmt = FORMAT_FCFA;
  feuilleVentes.getColumn("caNet").numFmt = FORMAT_FCFA;
  if (lignesVente.length > 0) {
    const ligneTotal = feuilleVentes.addRow({
      article: "TOTAL",
      caBrut: { formula: `SUM(H2:H${lignesVente.length + 1})` },
      caNet: { formula: `SUM(I2:I${lignesVente.length + 1})` },
    });
    ligneTotal.font = { bold: true };
  }

  // --- Charges ---
  const feuilleCharges = workbook.addWorksheet("Charges");
  feuilleCharges.columns = [
    { header: "Date", key: "date", width: 12 },
    { header: "Catégorie", key: "categorie", width: 18 },
    { header: "Libellé", key: "libelle", width: 30 },
    { header: "Montant", key: "montant", width: 14 },
  ];
  styleEntete(feuilleCharges);
  for (const c of charges) {
    feuilleCharges.addRow({ date: c.date, categorie: c.categorie, libelle: c.libelle, montant: c.montant });
  }
  feuilleCharges.getColumn("date").numFmt = FORMAT_DATE;
  feuilleCharges.getColumn("montant").numFmt = FORMAT_FCFA;
  if (charges.length > 0) {
    const ligneTotal = feuilleCharges.addRow({
      libelle: "TOTAL",
      montant: { formula: `SUM(D2:D${charges.length + 1})` },
    });
    ligneTotal.font = { bold: true };
  }

  // --- Stock ---
  const feuilleStock = workbook.addWorksheet("Stock");
  feuilleStock.columns = [
    { header: "Catégorie", key: "categorie", width: 18 },
    { header: "Article", key: "article", width: 24 },
    { header: "Unité", key: "unite", width: 12 },
    { header: "Stock actuel", key: "stock", width: 12 },
    { header: "Seuil minimum", key: "seuil", width: 14 },
    { header: "Prix d'achat", key: "prixAchat", width: 14 },
    { header: "Prix de vente", key: "prixVente", width: 14 },
    { header: "Valeur du stock", key: "valeur", width: 16 },
  ];
  styleEntete(feuilleStock);
  for (const a of articles) {
    feuilleStock.addRow({
      categorie: a.categorie,
      article: a.article,
      unite: a.unite,
      stock: a.stockActuel,
      seuil: a.seuilMinimum,
      prixAchat: a.prixAchat,
      prixVente: a.prixVente,
      valeur: a.stockActuel * a.prixAchat,
    });
  }
  feuilleStock.getColumn("prixAchat").numFmt = FORMAT_FCFA;
  feuilleStock.getColumn("prixVente").numFmt = FORMAT_FCFA;
  feuilleStock.getColumn("valeur").numFmt = FORMAT_FCFA;
  if (articles.length > 0) {
    const ligneTotal = feuilleStock.addRow({
      article: "TOTAL",
      valeur: { formula: `SUM(H2:H${articles.length + 1})` },
    });
    ligneTotal.font = { bold: true };
  }

  return workbook;
}
