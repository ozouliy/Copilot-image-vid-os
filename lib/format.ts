/** Formate un montant en Francs CFA, ex : 12 500 FCFA */
export function formatFcfa(montant: number): string {
  const arrondi = Math.round(montant);
  return `${arrondi.toLocaleString("fr-FR")} FCFA`;
}

/** Formate une date au format court français, ex : 22/08/2026 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("fr-FR");
}

/** Formate une heure, ex : 14:35 */
export function formatHeure(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export const MODES_PAIEMENT = [
  { value: "ESPECES", label: "Espèces" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "CARTE_BANCAIRE", label: "Carte bancaire" },
  { value: "VIREMENT", label: "Virement" },
  { value: "CREDIT_CLIENT", label: "Crédit client" },
] as const;

export function labelModePaiement(mode: string): string {
  return MODES_PAIEMENT.find((m) => m.value === mode)?.label ?? mode;
}

export const CATEGORIES_CHARGES_DEFAUT = [
  "Loyer",
  "Salaires",
  "Achats",
  "Électricité",
  "Eau",
  "Téléphone / Internet",
  "Maintenance",
  "Autre",
];

export const CATEGORIES_ARTICLES_DEFAUT = [
  "Bières",
  "Vins",
  "Spiritueux",
  "Boissons gazeuses",
  "Jus & eaux",
  "Cocktails",
  "Snacks",
  "Autre",
];

/** Début et fin du mois courant (ou d'un mois donné au format YYYY-MM). */
export function bornesMois(mois?: string): { debut: Date; fin: Date } {
  const maintenant = new Date();
  let annee = maintenant.getFullYear();
  let moisIndex = maintenant.getMonth();
  if (mois && /^\d{4}-\d{2}$/.test(mois)) {
    const [a, m] = mois.split("-").map(Number);
    annee = a;
    moisIndex = m - 1;
  }
  const debut = new Date(annee, moisIndex, 1, 0, 0, 0, 0);
  const fin = new Date(annee, moisIndex + 1, 1, 0, 0, 0, 0);
  return { debut, fin };
}
