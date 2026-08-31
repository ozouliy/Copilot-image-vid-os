"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte, Carte } from "@/components/ui/Card";
import { formatFcfa } from "@/lib/format";
import type { ClientDTO } from "@/lib/types";

export function GestionCredits() {
  const [clients, setClients] = useState<ClientDTO[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");

  const [remboursementOuvert, setRemboursementOuvert] = useState<string | null>(null);
  const [montantRemboursement, setMontantRemboursement] = useState("");

  async function charger() {
    const res = await fetch("/api/clients");
    const data = await res.json();
    setClients(data.clients ?? []);
  }

  useEffect(() => {
    charger().finally(() => setChargement(false));
  }, []);

  const clientsTries = [...clients].sort((a, b) => b.soldeDu - a.soldeDu);
  const totalCreances = clients.reduce((acc, c) => acc + c.soldeDu, 0);

  async function creerClient(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, telephone: telephone || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Création impossible.");
        return;
      }
      setNom("");
      setTelephone("");
      await charger();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  async function basculerActif(c: ClientDTO) {
    const res = await fetch(`/api/clients/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !c.actif }),
    });
    if (res.ok) await charger();
  }

  async function enregistrerRemboursement(clientId: string) {
    const montant = Number(montantRemboursement);
    if (!Number.isFinite(montant) || montant <= 0) {
      setErreur("Le montant du remboursement doit être un nombre positif.");
      return;
    }
    setErreur(null);
    const res = await fetch(`/api/clients/${clientId}/remboursements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ montant }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErreur(data.error ?? "Remboursement impossible.");
      return;
    }
    setRemboursementOuvert(null);
    setMontantRemboursement("");
    await charger();
  }

  if (chargement) return <p className="py-10 text-center text-texte-doux">Chargement…</p>;

  return (
    <div className="flex flex-col gap-4">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}

      <Carte className="flex items-center justify-between bg-orange-clair/40">
        <span className="text-sm text-texte-doux">Total des créances clients en cours</span>
        <span className="text-lg font-bold text-orange">{formatFcfa(totalCreances)}</span>
      </Carte>

      <Carte>
        <h3 className="mb-3 text-sm font-semibold text-texte-doux">Ajouter un client</h3>
        <form onSubmit={creerClient} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Champ label="Nom">
            <Entree value={nom} onChange={(e) => setNom(e.target.value)} required />
          </Champ>
          <Champ label="Téléphone (optionnel)">
            <Entree value={telephone} onChange={(e) => setTelephone(e.target.value)} />
          </Champ>
          <div className="flex items-end">
            <Button type="submit" disabled={envoi} className="w-full">
              {envoi ? "Ajout…" : "Ajouter"}
            </Button>
          </div>
        </form>
      </Carte>

      <div className="overflow-x-auto rounded-2xl border border-bordure bg-carte shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-bordure bg-orange-clair/40 text-left text-texte-doux">
              <th className="px-3 py-2">Client</th>
              <th className="px-3 py-2">Téléphone</th>
              <th className="px-3 py-2">Solde dû</th>
              <th className="px-3 py-2">Statut</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clientsTries.map((c) => (
              <tr key={c.id} className="border-b border-bordure/60 last:border-0">
                <td className="px-3 py-2 font-medium">{c.nom}</td>
                <td className="px-3 py-2">{c.telephone ?? "—"}</td>
                <td className={`px-3 py-2 font-bold ${c.soldeDu > 0 ? "text-danger" : "text-vert-fonce"}`}>
                  {formatFcfa(c.soldeDu)}
                </td>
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
                  {remboursementOuvert === c.id ? (
                    <div className="flex items-center gap-1.5">
                      <Entree
                        value={montantRemboursement}
                        onChange={(e) => setMontantRemboursement(e.target.value.replace(/[^\d.]/g, ""))}
                        placeholder="Montant"
                        className="w-28 py-1.5"
                        autoFocus
                      />
                      <Button
                        variante="primaire"
                        onClick={() => enregistrerRemboursement(c.id)}
                        className="px-3 py-1.5 text-xs"
                      >
                        Valider
                      </Button>
                      <Button
                        variante="fantome"
                        onClick={() => setRemboursementOuvert(null)}
                        className="px-2 py-1.5 text-xs"
                      >
                        Annuler
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {c.soldeDu > 0 && (
                        <Button
                          variante="secondaire"
                          onClick={() => {
                            setRemboursementOuvert(c.id);
                            setMontantRemboursement("");
                          }}
                          className="px-3 py-1.5 text-xs"
                        >
                          Encaisser un remboursement
                        </Button>
                      )}
                      <Button
                        variante={c.actif ? "danger" : "primaire"}
                        onClick={() => basculerActif(c)}
                        className="px-3 py-1.5 text-xs"
                      >
                        {c.actif ? "Désactiver" : "Activer"}
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-texte-doux">
                  Aucun client pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
