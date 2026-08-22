"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte, Carte } from "@/components/ui/Card";
import type { ArticleStockDTO } from "@/lib/types";

const CHAMPS_VIDES = { categorie: "", article: "", unite: "unité", stockActuel: "0", seuilMinimum: "0", prixAchat: "0", prixVente: "0" };

export function GestionStock() {
  const [articles, setArticles] = useState<ArticleStockDTO[]>([]);
  const [categoriesSuggerees, setCategoriesSuggerees] = useState<string[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [formulaire, setFormulaire] = useState(CHAMPS_VIDES);
  const [envoiFormulaire, setEnvoiFormulaire] = useState(false);
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);

  async function charger() {
    const [resArticles, resSettings] = await Promise.all([
      fetch("/api/stock"),
      fetch("/api/settings"),
    ]);
    const dataArticles = await resArticles.json();
    const dataSettings = await resSettings.json();
    setArticles(dataArticles.articles ?? []);
    setCategoriesSuggerees(dataSettings.settings?.categoriesArticles ?? []);
  }

  useEffect(() => {
    charger().finally(() => setChargement(false));
  }, []);

  const categoriesExistantes = useMemo(
    () => Array.from(new Set([...categoriesSuggerees, ...articles.map((a) => a.categorie)])),
    [categoriesSuggerees, articles],
  );

  async function ajouterArticle(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoiFormulaire(true);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formulaire,
          stockActuel: Number(formulaire.stockActuel),
          seuilMinimum: Number(formulaire.seuilMinimum),
          prixAchat: Number(formulaire.prixAchat),
          prixVente: Number(formulaire.prixVente),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Impossible d'ajouter l'article.");
        return;
      }
      setFormulaire(CHAMPS_VIDES);
      setAfficherFormulaire(false);
      await charger();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoiFormulaire(false);
    }
  }

  async function modifierArticle(id: string, champs: Partial<ArticleStockDTO>) {
    setErreur(null);
    const res = await fetch(`/api/stock/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(champs),
    });
    const data = await res.json();
    if (!res.ok) {
      setErreur(data.error ?? "Modification impossible.");
      return;
    }
    await charger();
  }

  async function supprimerArticle(id: string) {
    if (!confirm("Supprimer définitivement cet article ?")) return;
    const res = await fetch(`/api/stock/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setErreur(data.error ?? "Suppression impossible.");
      return;
    }
    await charger();
  }

  if (chargement) return <p className="py-10 text-center text-texte-doux">Chargement…</p>;

  return (
    <div className="flex flex-col gap-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}

      <div>
        <Button variante="orange" onClick={() => setAfficherFormulaire((v) => !v)}>
          {afficherFormulaire ? "Fermer" : "+ Ajouter un article"}
        </Button>
      </div>

      {afficherFormulaire && (
        <Carte>
          <form onSubmit={ajouterArticle} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Champ label="Catégorie">
              <Entree
                list="categories-articles"
                value={formulaire.categorie}
                onChange={(e) => setFormulaire({ ...formulaire, categorie: e.target.value })}
                required
              />
              <datalist id="categories-articles">
                {categoriesExistantes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Champ>
            <Champ label="Nom de l'article">
              <Entree
                value={formulaire.article}
                onChange={(e) => setFormulaire({ ...formulaire, article: e.target.value })}
                required
              />
            </Champ>
            <Champ label="Unité">
              <Entree
                value={formulaire.unite}
                onChange={(e) => setFormulaire({ ...formulaire, unite: e.target.value })}
                placeholder="bouteille, casier, cl…"
              />
            </Champ>
            <Champ label="Stock actuel">
              <Entree
                type="number"
                min={0}
                value={formulaire.stockActuel}
                onChange={(e) => setFormulaire({ ...formulaire, stockActuel: e.target.value })}
              />
            </Champ>
            <Champ label="Seuil minimum">
              <Entree
                type="number"
                min={0}
                value={formulaire.seuilMinimum}
                onChange={(e) => setFormulaire({ ...formulaire, seuilMinimum: e.target.value })}
              />
            </Champ>
            <Champ label="Prix d'achat (FCFA)">
              <Entree
                type="number"
                min={0}
                value={formulaire.prixAchat}
                onChange={(e) => setFormulaire({ ...formulaire, prixAchat: e.target.value })}
              />
            </Champ>
            <Champ label="Prix de vente (FCFA)">
              <Entree
                type="number"
                min={0}
                value={formulaire.prixVente}
                onChange={(e) => setFormulaire({ ...formulaire, prixVente: e.target.value })}
              />
            </Champ>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={envoiFormulaire}>
                {envoiFormulaire ? "Ajout…" : "Ajouter l'article"}
              </Button>
            </div>
          </form>
        </Carte>
      )}

      <div className="overflow-x-auto rounded-2xl border border-bordure bg-carte shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-bordure bg-vert-clair/40 text-left text-texte-doux">
              <th className="px-3 py-2">Catégorie</th>
              <th className="px-3 py-2">Article</th>
              <th className="px-3 py-2">Stock</th>
              <th className="px-3 py-2">Seuil min.</th>
              <th className="px-3 py-2">Prix achat</th>
              <th className="px-3 py-2">Prix vente</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <LigneArticle
                key={a.id}
                article={a}
                enAlerte={a.stockActuel < a.seuilMinimum}
                onModifier={modifierArticle}
                onSupprimer={supprimerArticle}
              />
            ))}
            {articles.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-texte-doux">
                  Aucun article. Ajoutez votre premier article ci-dessus.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LigneArticle({
  article,
  enAlerte,
  onModifier,
  onSupprimer,
}: {
  article: ArticleStockDTO;
  enAlerte: boolean;
  onModifier: (id: string, champs: Partial<ArticleStockDTO>) => Promise<void>;
  onSupprimer: (id: string) => Promise<void>;
}) {
  const [valeurs, setValeurs] = useState({
    stockActuel: String(article.stockActuel),
    seuilMinimum: String(article.seuilMinimum),
    prixAchat: String(article.prixAchat),
    prixVente: String(article.prixVente),
  });
  const [enregistrement, setEnregistrement] = useState(false);

  async function enregistrer() {
    setEnregistrement(true);
    await onModifier(article.id, {
      stockActuel: Number(valeurs.stockActuel),
      seuilMinimum: Number(valeurs.seuilMinimum),
      prixAchat: Number(valeurs.prixAchat),
      prixVente: Number(valeurs.prixVente),
    });
    setEnregistrement(false);
  }

  return (
    <tr className={`border-b border-bordure/60 last:border-0 ${enAlerte ? "bg-danger-clair/50" : ""}`}>
      <td className="px-3 py-2 font-medium">{article.categorie}</td>
      <td className="px-3 py-2">
        {article.article}
        {enAlerte && <span className="ml-2 rounded-full bg-danger px-2 py-0.5 text-[10px] font-bold text-white">STOCK BAS</span>}
        {!article.actif && <span className="ml-2 rounded-full bg-gray-300 px-2 py-0.5 text-[10px] font-bold text-gray-700">INACTIF</span>}
      </td>
      <td className="px-3 py-1">
        <Entree
          type="number"
          className="w-20 py-1"
          value={valeurs.stockActuel}
          onChange={(e) => setValeurs({ ...valeurs, stockActuel: e.target.value })}
        />
      </td>
      <td className="px-3 py-1">
        <Entree
          type="number"
          className="w-20 py-1"
          value={valeurs.seuilMinimum}
          onChange={(e) => setValeurs({ ...valeurs, seuilMinimum: e.target.value })}
        />
      </td>
      <td className="px-3 py-1">
        <Entree
          type="number"
          className="w-24 py-1"
          value={valeurs.prixAchat}
          onChange={(e) => setValeurs({ ...valeurs, prixAchat: e.target.value })}
        />
      </td>
      <td className="px-3 py-1">
        <Entree
          type="number"
          className="w-24 py-1"
          value={valeurs.prixVente}
          onChange={(e) => setValeurs({ ...valeurs, prixVente: e.target.value })}
        />
      </td>
      <td className="whitespace-nowrap px-3 py-2">
        <div className="flex gap-1.5">
          <Button variante="secondaire" onClick={enregistrer} disabled={enregistrement} className="px-3 py-1.5 text-xs">
            Enregistrer
          </Button>
          <Button
            variante="fantome"
            onClick={() => onModifier(article.id, { actif: !article.actif })}
            className="px-3 py-1.5 text-xs"
          >
            {article.actif ? "Désactiver" : "Activer"}
          </Button>
          <Button variante="danger" onClick={() => onSupprimer(article.id)} className="px-3 py-1.5 text-xs">
            Supprimer
          </Button>
        </div>
      </td>
    </tr>
  );
}
