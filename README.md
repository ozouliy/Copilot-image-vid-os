# Gestion Bar 🍹

Application web de gestion pour bars (ventes, stock, charges) en **FCFA**, pensée pour
les gérants de bars en Afrique. Deux types de comptes : **Propriétaire** et **Caissière**.

## Fonctionnalités

- **Authentification maison** : identifiant + code PIN à 4 chiffres (pas d'OAuth), PIN
  haché avec bcrypt en base de données.
- **Écran Caissière** : vente au format **panier** (plusieurs articles réglés en une
  seule fois), catégorie/article depuis le stock, prix modifiable, mode de paiement
  (dont vente à crédit avec choix/création du client), calcul automatique du CA
  brut/net, liste des ventes du jour, **reçu imprimable** après chaque vente. Interface
  avec gros boutons, pensée mobile/tablette.
- **Tableau de bord Propriétaire** : KPI du mois (CA net, charges, bénéfice net, alertes
  stock), graphiques (CA par catégorie, charges, mode de paiement), gestion du stock
  avec alerte visuelle et **prévision de rupture** basée sur les ventes des 7 derniers
  jours, gestion des charges, **suivi des crédits clients** (solde dû, remboursements),
  **export Excel** (ventes, charges, stock, résumé du mois), gestion des comptes
  caissières (création, désactivation, réinitialisation du PIN) et paramètres (nom du
  bar, objectif de CA, catégories personnalisables).

## Stack technique

- [Next.js](https://nextjs.org/) 16 (App Router) — front et back dans un seul projet.
- [Prisma](https://www.prisma.io/) + SQLite (base de données autonome, un simple fichier,
  aucun serveur externe à gérer).
- Sessions via cookie **httpOnly** signé (HMAC), créé après connexion identifiant + PIN.
- [Tailwind CSS](https://tailwindcss.com/) v4 pour l'interface, [Recharts](https://recharts.org/)
  pour les graphiques.

## Installation

Prérequis : [Node.js](https://nodejs.org/) 20.9 ou supérieur.

```bash
npm install
```

L'installation génère automatiquement le client Prisma et applique les migrations
(`postinstall`) : la base de données SQLite (`prisma/dev.db`) est créée avec toutes les
tables nécessaires, prête à l'emploi. Aucune configuration supplémentaire n'est requise.

Si besoin de relancer la création de la base manuellement :

```bash
npx prisma migrate deploy
```

## Lancement

```bash
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

## Premier lancement : création du compte Propriétaire

À la toute première ouverture de l'application (aucun compte en base), l'écran de
connexion affiche automatiquement un formulaire de création du **compte Propriétaire** :

1. Renseignez votre nom, un identifiant de connexion et un code PIN à 4 chiffres
   (avec confirmation).
2. Validez : vous êtes automatiquement connecté et redirigé vers le tableau de bord.

Ce compte a accès à tout. Les fois suivantes, l'écran de connexion classique
(identifiant + PIN) s'affiche.

## Utilisation de base

### En tant que Propriétaire

1. **Stock** : ajoutez vos articles (catégorie, nom, unité, stock actuel, seuil minimum,
   prix d'achat, prix de vente). C'est ce stock qui alimente le formulaire de vente de
   la caissière.
2. **Comptes caissières** : créez un compte par caissière (nom + identifiant). Un code
   PIN à 4 chiffres est généré automatiquement et affiché **une seule fois** — notez-le
   pour le communiquer à la caissière (il peut être réinitialisé à tout moment).
3. **Charges** : enregistrez vos charges du mois (loyer, salaires, achats, électricité…).
4. **Tableau de bord** : suivez le CA net, les charges, le bénéfice net et les alertes de
   stock du mois en cours, ainsi que la prévision de rupture de stock.
5. **Paramètres** : personnalisez le nom du bar, l'objectif de CA mensuel, le seuil
   d'alerte de rupture (en jours) et les catégories d'articles/charges.

### En tant que Caissière

1. Connectez-vous avec l'identifiant et le PIN fournis par le Propriétaire.
2. Choisissez une catégorie, un article (le prix se pré-remplit depuis le stock mais
   reste modifiable) et une quantité, puis cliquez sur **« + Ajouter au panier »**.
   Répétez pour chaque article demandé par le client.
3. Choisissez le **mode de paiement** pour l'ensemble du panier. Pour une vente à
   crédit, sélectionnez le client (ou créez-le à la volée), puis validez la vente.
4. Le stock est automatiquement décrémenté, la vente apparaît dans « Mes ventes du
   jour », et un **reçu imprimable** est disponible immédiatement (icône 🧾).

## Crédits clients

Une vente réglée en « Crédit client » enregistre la dette du client. Le Propriétaire
suit l'ensemble des soldes dus dans **Crédits clients** (tableau de bord), où il peut
aussi enregistrer un remboursement (partiel ou total) — la caissière peut également
encaisser un remboursement au comptoir via l'API dédiée.

## Export comptable

Depuis le tableau de bord, le bouton **« Exporter (Excel) »** télécharge un classeur
`.xlsx` du mois en cours avec 4 feuilles : Résumé (KPI du mois), Ventes (détail ligne
par ligne), Charges et Stock (valeur du stock actuel) — prêt à transmettre à un
comptable.

## Modèle de calcul

- **CA brut** d'une vente = quantité × prix unitaire saisi.
- **CA net** d'une vente = CA brut − (quantité × prix d'achat de l'article), c'est-à-dire
  la marge brute réalisée sur la vente.
- **Bénéfice net** (tableau de bord) = somme des CA net du mois − total des charges
  du mois.
- Une vente (« Transaction ») peut contenir plusieurs lignes (articles) réglées en une
  seule fois avec un seul mode de paiement ; chaque ligne décrémente son propre article
  en stock.

## Structure du projet

```
app/                 Pages (App Router) et routes API
  api/                Routes API (auth, ventes, stock, charges, comptes, paramètres…)
  caissiere/          Écran de saisie des ventes
  dashboard/          Tableau de bord Propriétaire et sous-pages
  login/              Écran de connexion / création du 1er compte
components/          Composants React réutilisables (UI, dashboard, caissière)
lib/                 Logique serveur partagée (auth, session, Prisma, agrégations)
prisma/              Schéma de base de données et migrations
proxy.ts             Protection des routes selon le rôle (remplace middleware.ts)
```

## Variables d'environnement

Un fichier `.env` est fourni avec des valeurs par défaut adaptées au développement local :

- `DATABASE_URL` : emplacement du fichier SQLite (par défaut `file:./prisma/dev.db`).
- `SESSION_SECRET` : secret utilisé pour signer les cookies de session. **À changer
  impérativement en production** (une longue chaîne aléatoire).

## Sauvegarde des données

Toutes les données sont stockées dans le fichier `prisma/dev.db`. Pour sauvegarder
l'application, il suffit de copier ce fichier.
