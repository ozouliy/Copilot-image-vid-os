// Types partagés entre l'API et les composants client (indépendants du client Prisma généré).

export type ModePaiement =
  | "ESPECES"
  | "MOBILE_MONEY"
  | "CARTE_BANCAIRE"
  | "VIREMENT"
  | "CREDIT_CLIENT";

export interface ArticleStockDTO {
  id: string;
  categorie: string;
  article: string;
  unite: string;
  stockActuel: number;
  seuilMinimum: number;
  prixAchat: number;
  prixVente: number;
  actif: boolean;
}

export interface VenteDTO {
  id: string;
  date: string;
  categorie: string;
  quantite: number;
  prixUnitaire: number;
  modePaiement: ModePaiement;
  caBrut: number;
  caNet: number;
  article: { id: string; article: string; unite: string };
  caissiere?: { nom: string };
}

export interface CaissiereDTO {
  id: string;
  nom: string;
  identifiant: string;
  actif: boolean;
  createdAt?: string;
}

export interface ChargeDTO {
  id: string;
  date: string;
  categorie: string;
  libelle: string;
  montant: number;
}

export interface ParametresDTO {
  nomBar: string;
  objectifCaMensuel: number;
  seuilAlerteStock: number;
  categoriesArticles: string[];
  categoriesCharges: string[];
}

export interface PrevisionArticleDTO {
  id: string;
  categorie: string;
  article: string;
  unite: string;
  stockActuel: number;
  consommationMoyenneJour: number;
  joursRestants: number | null;
  enAlerte: boolean;
}

export interface DashboardDTO {
  kpis: {
    caNet: number;
    chargesTotales: number;
    beneficeNet: number;
    articlesEnAlerte: number;
  };
  caParCategorie: { categorie: string; total: number }[];
  chargesParCategorie: { categorie: string; total: number }[];
  caParModePaiement: { mode: ModePaiement; total: number }[];
  objectifCaMensuel: number;
  progressionObjectifPct: number | null;
}
