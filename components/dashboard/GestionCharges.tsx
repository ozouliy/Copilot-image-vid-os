"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte, Carte } from "@/components/ui/Card";
import { formatDate, formatFcfa } from "@/lib/format";
import type { ChargeDTO } from "@/lib/types";

const AUJOURDHUI = () => new Date().toISOString().slice(0, 10);

export function GestionCharges() {
  const [charges, setCharges] = useState<ChargeDTO[]>([]);
  const [categoriesSuggerees, setCategoriesSuggerees] = useState<string[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const [categorie, setCategorie] = useState("");
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState("");
  const [date, setDate] = useState(AUJOURDHUI());

  async function charger() {
    const [resCharges, resSettings] = await Promise.all([
      fetch("/api/expenses"),
      fetch("/api/settings"),
    ]);
    const dataCharges = await resCharges.json();
    const dataSettings = await resSettings.json();
    setCharges(dataCharges.charges ?? []);
    setCategoriesSuggerees(dataSettings.settings?.categoriesCharges ?? []);
  }

  useEffect(() => {
    charger().finally(() => setChargement(false));
  }, []);

  const totalMois = charges.reduce((acc, c) => acc + c.montant, 0);

  async function ajouterCharge(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categorie, libelle, montant: Number(montant), date }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Impossible d'ajouter la charge.");
        return;
      }
      setCategorie("");
      setLibelle("");
      setMontant("");
      setDate(AUJOURDHUI());
      await charger();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer(id: string) {
    if (!confirm("Supprimer cette charge ?")) return;
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    if (res.ok) await charger();
  }

  if (chargement) return <p className="py-10 text-center text-texte-doux">Chargement…</p>;

  return (
    <div className="flex flex-col gap-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}

      <Carte>
        <form onSubmit={ajouterCharge} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Champ label="Catégorie">
            <Entree list="categories-charges" value={categorie} onChange={(e) => setCategorie(e.target.value)} required />
            <datalist id="categories-charges">
              {categoriesSuggerees.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Champ>
          <Champ label="Libellé" className="sm:col-span-2">
            <Entree value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Ex : Facture SBEE août" required />
          </Champ>
          <Champ label="Montant (FCFA)">
            <Entree type="number" min={0} value={montant} onChange={(e) => setMontant(e.target.value)} required />
          </Champ>
          <Champ label="Date">
            <Entree type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Champ>
          <div className="sm:col-span-4">
            <Button type="submit" variante="orange" disabled={envoi}>
              {envoi ? "Ajout…" : "Ajouter la charge"}
            </Button>
          </div>
        </form>
      </Carte>

      <Carte className="flex items-center justify-between">
        <span className="text-sm text-texte-doux">Total des charges du mois</span>
        <span className="text-lg font-bold text-orange">{formatFcfa(totalMois)}</span>
      </Carte>

      <div className="overflow-x-auto rounded-2xl border border-bordure bg-carte shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-bordure bg-orange-clair/40 text-left text-texte-doux">
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Catégorie</th>
              <th className="px-3 py-2">Libellé</th>
              <th className="px-3 py-2">Montant</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {charges.map((c) => (
              <tr key={c.id} className="border-b border-bordure/60 last:border-0">
                <td className="px-3 py-2">{formatDate(c.date)}</td>
                <td className="px-3 py-2 font-medium">{c.categorie}</td>
                <td className="px-3 py-2">{c.libelle}</td>
                <td className="px-3 py-2 font-semibold">{formatFcfa(c.montant)}</td>
                <td className="px-3 py-2 text-right">
                  <Button variante="fantome" onClick={() => supprimer(c.id)} className="px-2 py-1 text-xs text-danger">
                    Supprimer
                  </Button>
                </td>
              </tr>
            ))}
            {charges.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-texte-doux">
                  Aucune charge enregistrée ce mois-ci.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
