"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree, Selection } from "@/components/ui/Field";
import { Carte, Alerte } from "@/components/ui/Card";
import { formatFcfa, formatHeure, MODES_PAIEMENT } from "@/lib/format";
import type { ArticleStockDTO, ModePaiement, VenteDTO } from "@/lib/types";

export function EcranCaisse() {
  const [articles, setArticles] = useState<ArticleStockDTO[]>([]);
  const [ventesDuJour, setVentesDuJour] = useState<VenteDTO[]>([]);
  const [chargement, setChargement] = useState(true);

  const [categorie, setCategorie] = useState("");
  const [articleId, setArticleId] = useState("");
  const [quantite, setQuantite] = useState("1");
  const [prixUnitaire, setPrixUnitaire] = useState("0");
  const [modePaiement, setModePaiement] = useState<ModePaiement>("ESPECES");

  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  // N'initialise la catégorie/article/prix par défaut qu'au tout premier chargement,
  // pour ne pas écraser la saisie en cours à chaque rafraîchissement après une vente.
  const premierChargement = useRef(true);

  async function chargerDonnees() {
    const [resArticles, resVentes] = await Promise.all([
      fetch("/api/stock"),
      fetch("/api/sales"),
    ]);
    const dataArticles = await resArticles.json();
    const dataVentes = await resVentes.json();
    const nouveauxArticles: ArticleStockDTO[] = dataArticles.articles ?? [];
    setArticles(nouveauxArticles);
    setVentesDuJour(dataVentes.ventes ?? []);

    if (premierChargement.current) {
      premierChargement.current = false;
      const premier = nouveauxArticles[0];
      if (premier) {
        setCategorie(premier.categorie);
        setArticleId(premier.id);
        setPrixUnitaire(String(premier.prixVente));
      }
    }
  }

  useEffect(() => {
    chargerDonnees().finally(() => setChargement(false));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.categorie))).sort((a, b) => a.localeCompare(b)),
    [articles],
  );
  const articlesFiltres = useMemo(
    () => articles.filter((a) => a.categorie === categorie),
    [articles, categorie],
  );
  const articleSelectionne = articles.find((a) => a.id === articleId);

  // Choix d'une catégorie : sélectionne aussitôt son premier article et pré-remplit son prix.
  function choisirCategorie(cat: string) {
    setCategorie(cat);
    const premier = articles.find((a) => a.categorie === cat);
    setArticleId(premier?.id ?? "");
    setPrixUnitaire(premier ? String(premier.prixVente) : "0");
  }

  // Choix d'un article : le prix unitaire se pré-remplit depuis le stock, mais reste modifiable.
  function choisirArticle(id: string) {
    setArticleId(id);
    const article = articles.find((a) => a.id === id);
    if (article) setPrixUnitaire(String(article.prixVente));
  }

  const quantiteNum = Number(quantite) || 0;
  const prixNum = Number(prixUnitaire) || 0;
  const caBrutApercu = quantiteNum * prixNum;
  const caNetApercu = caBrutApercu - quantiteNum * (articleSelectionne?.prixAchat ?? 0);

  const totalJourBrut = ventesDuJour.reduce((acc, v) => acc + v.caBrut, 0);
  const totalJourNet = ventesDuJour.reduce((acc, v) => acc + v.caNet, 0);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSucces(null);

    if (!articleId) {
      setErreur("Sélectionnez un article.");
      return;
    }
    if (quantiteNum <= 0) {
      setErreur("La quantité doit être supérieure à 0.");
      return;
    }
    if (prixNum < 0) {
      setErreur("Le prix unitaire est invalide.");
      return;
    }

    setEnvoi(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, quantite: quantiteNum, prixUnitaire: prixNum, modePaiement }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Impossible d'enregistrer la vente.");
        return;
      }
      setSucces(`Vente enregistrée : ${formatFcfa(data.vente.caBrut)}`);
      setQuantite("1");
      await chargerDonnees();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) {
    return <p className="py-10 text-center text-texte-doux">Chargement…</p>;
  }

  if (articles.length === 0) {
    return (
      <Alerte type="attention">
        Aucun article en stock pour le moment. Demandez au Propriétaire d&apos;ajouter des articles
        depuis le tableau de bord.
      </Alerte>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={soumettre} className="flex flex-col gap-4">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        {succes && <Alerte type="succes">{succes}</Alerte>}

        <Champ label="Catégorie">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => choisirCategorie(cat)}
                className={`bouton-tactile rounded-xl border px-4 font-semibold transition-colors ${
                  cat === categorie
                    ? "border-vert-fonce bg-vert-fonce text-white"
                    : "border-bordure bg-white text-foreground hover:bg-vert-clair"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </Champ>

        <Champ label="Article">
          <Selection
            value={articleId}
            onChange={(e) => choisirArticle(e.target.value)}
            className="bouton-tactile"
            required
          >
            {articlesFiltres.map((a) => (
              <option key={a.id} value={a.id}>
                {a.article} ({a.unite}) — stock : {a.stockActuel}
              </option>
            ))}
          </Selection>
        </Champ>

        <div className="grid grid-cols-2 gap-3">
          <Champ label="Quantité">
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setQuantite(String(Math.max(1, quantiteNum - 1)))}
                className="bouton-tactile w-12 rounded-xl border border-bordure bg-white text-xl font-bold hover:bg-vert-clair"
                aria-label="Diminuer la quantité"
              >
                −
              </button>
              <Entree
                value={quantite}
                onChange={(e) => setQuantite(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                className="bouton-tactile text-center text-lg font-semibold"
                required
              />
              <button
                type="button"
                onClick={() => setQuantite(String(quantiteNum + 1))}
                className="bouton-tactile w-12 rounded-xl border border-bordure bg-white text-xl font-bold hover:bg-vert-clair"
                aria-label="Augmenter la quantité"
              >
                +
              </button>
            </div>
          </Champ>

          <Champ label="Prix unitaire (FCFA)">
            <Entree
              value={prixUnitaire}
              onChange={(e) => setPrixUnitaire(e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              className="bouton-tactile text-lg font-semibold"
              required
            />
          </Champ>
        </div>

        <Champ label="Mode de paiement">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MODES_PAIEMENT.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setModePaiement(m.value)}
                className={`bouton-tactile rounded-xl border px-3 font-semibold transition-colors ${
                  modePaiement === m.value
                    ? "border-orange bg-orange text-white"
                    : "border-bordure bg-white text-foreground hover:bg-orange-clair"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Champ>

        <Carte className="flex items-center justify-between bg-vert-clair">
          <div>
            <p className="text-sm text-texte-doux">CA brut de la vente</p>
            <p className="text-xl font-bold text-vert-fonce">{formatFcfa(caBrutApercu)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-texte-doux">CA net de la vente</p>
            <p className="text-xl font-bold text-vert-fonce">{formatFcfa(caNetApercu)}</p>
          </div>
        </Carte>

        <Button type="submit" tactile disabled={envoi} className="text-lg">
          {envoi ? "Enregistrement…" : "✓ Enregistrer la vente"}
        </Button>
      </form>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">Mes ventes du jour</h2>
          <span className="text-sm text-texte-doux">{ventesDuJour.length} vente(s)</span>
        </div>

        <Carte className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-texte-doux">Total brut</p>
            <p className="font-bold">{formatFcfa(totalJourBrut)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-texte-doux">Total net</p>
            <p className="font-bold">{formatFcfa(totalJourNet)}</p>
          </div>
        </Carte>

        <ul className="flex flex-col gap-2">
          {ventesDuJour.map((v) => (
            <li
              key={v.id}
              className="flex items-center justify-between rounded-xl border border-bordure bg-carte px-4 py-3"
            >
              <div>
                <p className="font-semibold">
                  {v.article.article} × {v.quantite}
                </p>
                <p className="text-xs text-texte-doux">
                  {formatHeure(v.date)} · {v.categorie}
                </p>
              </div>
              <p className="font-bold text-vert-fonce">{formatFcfa(v.caBrut)}</p>
            </li>
          ))}
          {ventesDuJour.length === 0 && (
            <p className="py-4 text-center text-sm text-texte-doux">Aucune vente saisie pour le moment.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
