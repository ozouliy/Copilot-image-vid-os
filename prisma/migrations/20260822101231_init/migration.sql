-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nom" TEXT NOT NULL,
    "identifiant" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "articles_stock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categorie" TEXT NOT NULL,
    "article" TEXT NOT NULL,
    "unite" TEXT NOT NULL DEFAULT 'unité',
    "stockActuel" REAL NOT NULL DEFAULT 0,
    "seuilMinimum" REAL NOT NULL DEFAULT 0,
    "prixAchat" REAL NOT NULL DEFAULT 0,
    "prixVente" REAL NOT NULL DEFAULT 0,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ventes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "caissiereId" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "categorie" TEXT NOT NULL,
    "quantite" REAL NOT NULL,
    "prixUnitaire" REAL NOT NULL,
    "modePaiement" TEXT NOT NULL,
    "caBrut" REAL NOT NULL,
    "caNet" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ventes_caissiereId_fkey" FOREIGN KEY ("caissiereId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ventes_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "articles_stock" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "charges" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "categorie" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "montant" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "parametres" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'settings',
    "nomBar" TEXT NOT NULL DEFAULT 'Mon Bar',
    "objectifCaMensuel" REAL NOT NULL DEFAULT 0,
    "seuilAlerteStock" REAL NOT NULL DEFAULT 3,
    "categoriesArticles" TEXT NOT NULL DEFAULT '[]',
    "categoriesCharges" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "users_identifiant_key" ON "users"("identifiant");

-- CreateIndex
CREATE UNIQUE INDEX "articles_stock_categorie_article_key" ON "articles_stock"("categorie", "article");
