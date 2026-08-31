"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte, Carte } from "@/components/ui/Card";
import type { CaissiereDTO } from "@/lib/types";

export function GestionComptes() {
  const [caissieres, setCaissieres] = useState<CaissiereDTO[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [pinAffiche, setPinAffiche] = useState<{ nom: string; pin: string } | null>(null);

  const [nom, setNom] = useState("");
  const [identifiant, setIdentifiant] = useState("");
  const [pinPersonnalise, setPinPersonnalise] = useState("");
  const [envoi, setEnvoi] = useState(false);

  async function charger() {
    const res = await fetch("/api/users");
    const data = await res.json();
    setCaissieres(data.caissieres ?? []);
  }

  useEffect(() => {
    charger().finally(() => setChargement(false));
  }, []);

  async function creerCaissiere(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, identifiant, pin: pinPersonnalise || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Création impossible.");
        return;
      }
      setPinAffiche({ nom: data.caissiere.nom, pin: data.pin });
      setNom("");
      setIdentifiant("");
      setPinPersonnalise("");
      await charger();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  async function basculerActif(c: CaissiereDTO) {
    const res = await fetch(`/api/users/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !c.actif }),
    });
    if (res.ok) await charger();
  }

  async function reinitialiserPin(c: CaissiereDTO) {
    if (!confirm(`Réinitialiser le code PIN de ${c.nom} ?`)) return;
    const res = await fetch(`/api/users/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetPin: true }),
    });
    const data = await res.json();
    if (res.ok && data.pin) {
      setPinAffiche({ nom: c.nom, pin: data.pin });
    }
  }

  if (chargement) return <p className="py-10 text-center text-texte-doux">Chargement…</p>;

  return (
    <div className="flex flex-col gap-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}

      {pinAffiche && (
        <Alerte type="succes">
          Code PIN de <strong>{pinAffiche.nom}</strong> : <span className="text-lg font-mono">{pinAffiche.pin}</span>{" "}
          — communiquez-le à la caissière, il ne sera plus jamais affiché.{" "}
          <button onClick={() => setPinAffiche(null)} className="ml-2 underline">
            fermer
          </button>
        </Alerte>
      )}

      <Carte>
        <h3 className="mb-3 text-sm font-semibold text-texte-doux">Créer un compte caissière</h3>
        <form onSubmit={creerCaissiere} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Champ label="Nom">
            <Entree value={nom} onChange={(e) => setNom(e.target.value)} required />
          </Champ>
          <Champ label="Identifiant">
            <Entree value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} required />
          </Champ>
          <Champ label="Code PIN (optionnel)">
            <Entree
              value={pinPersonnalise}
              onChange={(e) => setPinPersonnalise(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              maxLength={4}
              placeholder="Généré automatiquement"
            />
          </Champ>
          <div className="flex items-end">
            <Button type="submit" disabled={envoi} className="w-full">
              {envoi ? "Création…" : "Créer"}
            </Button>
          </div>
        </form>
      </Carte>

      <div className="overflow-x-auto rounded-2xl border border-bordure bg-carte shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-bordure bg-vert-clair/40 text-left text-texte-doux">
              <th className="px-3 py-2">Nom</th>
              <th className="px-3 py-2">Identifiant</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {caissieres.map((c) => (
              <tr key={c.id} className="border-b border-bordure/60 last:border-0">
                <td className="px-3 py-2 font-medium">{c.nom}</td>
                <td className="px-3 py-2">{c.identifiant}</td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      c.actif ? "bg-vert-clair text-vert-fonce" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {c.actif ? "Actif" : "Désactivé"}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Button variante="secondaire" onClick={() => reinitialiserPin(c)} className="px-3 py-1.5 text-xs">
                      Réinitialiser le PIN
                    </Button>
                    <Button
                      variante={c.actif ? "danger" : "primaire"}
                      onClick={() => basculerActif(c)}
                      className="px-3 py-1.5 text-xs"
                    >
                      {c.actif ? "Désactiver" : "Activer"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {caissieres.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-texte-doux">
                  Aucune caissière pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
