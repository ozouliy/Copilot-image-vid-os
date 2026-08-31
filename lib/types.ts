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

export interface LigneVenteDTO {
  id: string;
  categorie: string;
  quantite: number;
  prixUnitaire: number;
  caBrut: number;
  caNet: number;
  article: { id: string; article: string; unite: string };
}

export interface TransactionDTO {
  id: string;
  date: string;
  modePaiement: ModePaiement;
  caBrutTotal: number;
  caNetTotal: number;
  lignes: LigneVenteDTO[];
  caissiere?: { nom: string };
  client?: { id: string; nom: string } | null;
}

export interface ClientDTO {
  id: string;
  nom: string;
  telephone: string | null;
  actif: boolean;
  soldeDu: number;
}

export interface RemboursementDTO {
  id: string;
  clientId: string;
  montant: number;
  date: string;
  note: string | null;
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
