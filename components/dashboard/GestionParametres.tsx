"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte, Carte } from "@/components/ui/Card";
import type { ParametresDTO } from "@/lib/types";

export function GestionParametres() {
  const [parametres, setParametres] = useState<ParametresDTO | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const [nomBar, setNomBar] = useState("");
  const [objectifCaMensuel, setObjectifCaMensuel] = useState("0");
  const [seuilAlerteStock, setSeuilAlerteStock] = useState("3");
  const [categoriesArticles, setCategoriesArticles] = useState<string[]>([]);
  const [categoriesCharges, setCategoriesCharges] = useState<string[]>([]);
  const [nouvelleCategorieArticle, setNouvelleCategorieArticle] = useState("");
  const [nouvelleCategorieCharge, setNouvelleCategorieCharge] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data: { settings: ParametresDTO }) => {
        setParametres(data.settings);
        setNomBar(data.settings.nomBar);
        setObjectifCaMensuel(String(data.settings.objectifCaMensuel));
        setSeuilAlerteStock(String(data.settings.seuilAlerteStock));
        setCategoriesArticles(data.settings.categoriesArticles);
        setCategoriesCharges(data.settings.categoriesCharges);
      })
      .finally(() => setChargement(false));
  }, []);

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSucces(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomBar,
          objectifCaMensuel: Number(objectifCaMensuel),
          seuilAlerteStock: Number(seuilAlerteStock),
          categoriesArticles,
          categoriesCharges,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Enregistrement impossible.");
        return;
      }
      setSucces("Paramètres enregistrés.");
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  function ajouterCategorie(liste: string[], setListe: (v: string[]) => void, valeur: string, reset: () => void) {
    const v = valeur.trim();
    if (v && !liste.includes(v)) setListe([...liste, v]);
    reset();
  }

  if (chargement || !parametres) return <p className="py-10 text-center text-texte-doux">Chargement…</p>;

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      {succes && <Alerte type="succes">{succes}</Alerte>}

      <Carte className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Champ label="Nom du bar">
          <Entree value={nomBar} onChange={(e) => setNomBar(e.target.value)} required />
        </Champ>
        <Champ label="Objectif de CA mensuel (FCFA)">
          <Entree type="number" min={0} value={objectifCaMensuel} onChange={(e) => setObjectifCaMensuel(e.target.value)} />
        </Champ>
        <Champ label="Seuil d'alerte de rupture (jours)">
          <Entree type="number" min={0} value={seuilAlerteStock} onChange={(e) => setSeuilAlerteStock(e.target.value)} />
        </Champ>
      </Carte>

      <Carte>
        <h3 className="mb-3 text-sm font-semibold text-texte-doux">Catégories d&apos;articles</h3>
        <ListeCategories liste={categoriesArticles} onRetirer={(v) => setCategoriesArticles(categoriesArticles.filter((c) => c !== v))} />
        <div className="mt-3 flex gap-2">
          <Entree
            value={nouvelleCategorieArticle}
            onChange={(e) => setNouvelleCategorieArticle(e.target.value)}
            placeholder="Nouvelle catégorie d'article"
            className="max-w-xs"
          />
          <Button
            type="button"
            variante="secondaire"
            onClick={() =>
              ajouterCategorie(categoriesArticles, setCategoriesArticles, nouvelleCategorieArticle, () =>
                setNouvelleCategorieArticle(""),
              )
            }
          >
            Ajouter
          </Button>
        </div>
      </Carte>

      <Carte>
        <h3 className="mb-3 text-sm font-semibold text-texte-doux">Catégories de charges</h3>
        <ListeCategories liste={categoriesCharges} onRetirer={(v) => setCategoriesCharges(categoriesCharges.filter((c) => c !== v))} />
        <div className="mt-3 flex gap-2">
          <Entree
            value={nouvelleCategorieCharge}
            onChange={(e) => setNouvelleCategorieCharge(e.target.value)}
            placeholder="Nouvelle catégorie de charge"
            className="max-w-xs"
          />
          <Button
            type="button"
            variante="secondaire"
            onClick={() =>
              ajouterCategorie(categoriesCharges, setCategoriesCharges, nouvelleCategorieCharge, () =>
                setNouvelleCategorieCharge(""),
              )
            }
          >
            Ajouter
          </Button>
        </div>
      </Carte>

      <div>
        <Button type="submit" disabled={envoi}>
          {envoi ? "Enregistrement…" : "Enregistrer les paramètres"}
        </Button>
      </div>
    </form>
  );
}

function ListeCategories({ liste, onRetirer }: { liste: string[]; onRetirer: (v: string) => void }) {
  if (liste.length === 0) return <p className="text-sm text-texte-doux">Aucune catégorie pour le moment.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {liste.map((c) => (
        <span key={c} className="flex items-center gap-1.5 rounded-full bg-vert-clair px-3 py-1 text-sm text-vert-fonce">
          {c}
          <button type="button" onClick={() => onRetirer(c)} className="font-bold text-vert-fonce hover:text-danger" aria-label={`Retirer ${c}`}>
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
