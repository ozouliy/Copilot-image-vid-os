"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Champ, Entree } from "@/components/ui/Field";
import { Alerte } from "@/components/ui/Card";

export default function PageConnexion() {
  const router = useRouter();
  const [chargement, setChargement] = useState(true);
  const [besoinConfiguration, setBesoinConfiguration] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup")
      .then((res) => res.json())
      .then((data) => setBesoinConfiguration(Boolean(data.needsSetup)))
      .catch(() => setBesoinConfiguration(false))
      .finally(() => setChargement(false));
  }, []);

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-gradient-to-br from-vert-clair via-background to-orange-clair px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-vert-fonce text-2xl text-white shadow-md">
            🍹
          </div>
          <h1 className="text-2xl font-bold text-vert-fonce">Gestion Bar</h1>
          <p className="text-sm text-texte-doux">Ventes · Stock · Charges — en FCFA</p>
        </div>

        <div className="rounded-2xl border border-bordure bg-carte p-6 shadow-md">
          {chargement ? (
            <p className="py-8 text-center text-texte-doux">Chargement…</p>
          ) : besoinConfiguration ? (
            <FormulaireConfiguration onSucces={() => router.push("/")} />
          ) : (
            <FormulaireConnexion onSucces={() => router.push("/")} />
          )}
        </div>
      </div>
    </div>
  );
}

function FormulaireConnexion({ onSucces }: { onSucces: () => void }) {
  const [identifiant, setIdentifiant] = useState("");
  const [pin, setPin] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Connexion impossible.");
        return;
      }
      onSucces();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Connexion</h2>
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      <Champ label="Identifiant">
        <Entree
          value={identifiant}
          onChange={(e) => setIdentifiant(e.target.value)}
          autoComplete="username"
          required
          autoFocus
        />
      </Champ>
      <Champ label="Code PIN (4 chiffres)">
        <Entree
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="current-password"
          required
          className="text-center text-2xl tracking-[0.5em]"
        />
      </Champ>
      <Button type="submit" tactile disabled={envoi} className="mt-2">
        {envoi ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}

function FormulaireConfiguration({ onSucces }: { onSucces: () => void }) {
  const [nom, setNom] = useState("");
  const [identifiant, setIdentifiant] = useState("");
  const [pin, setPin] = useState("");
  const [confirmationPin, setConfirmationPin] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);

    if (pin !== confirmationPin) {
      setErreur("Les deux codes PIN ne correspondent pas.");
      return;
    }
    setEnvoi(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, identifiant, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Création impossible.");
        return;
      }
      onSucces();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Bienvenue 👋</h2>
        <p className="text-sm text-texte-doux">
          Premier lancement : créez votre compte Propriétaire pour commencer.
        </p>
      </div>
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      <Champ label="Votre nom">
        <Entree value={nom} onChange={(e) => setNom(e.target.value)} required autoFocus />
      </Champ>
      <Champ label="Identifiant de connexion">
        <Entree value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} required />
      </Champ>
      <div className="grid grid-cols-2 gap-3">
        <Champ label="Code PIN (4 chiffres)">
          <Entree
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            maxLength={4}
            required
            className="text-center text-xl tracking-widest"
          />
        </Champ>
        <Champ label="Confirmer le PIN">
          <Entree
            value={confirmationPin}
            onChange={(e) => setConfirmationPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            maxLength={4}
            required
            className="text-center text-xl tracking-widest"
          />
        </Champ>
      </div>
      <Button type="submit" variante="orange" tactile disabled={envoi} className="mt-2">
        {envoi ? "Création…" : "Créer mon compte Propriétaire"}
      </Button>
    </form>
  );
}
