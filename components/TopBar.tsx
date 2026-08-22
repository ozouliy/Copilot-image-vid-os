"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function TopBar({
  titre,
  sousTitre,
  nomUtilisateur,
}: {
  titre: string;
  sousTitre?: string;
  nomUtilisateur: string;
}) {
  const router = useRouter();
  const [deconnexionEnCours, setDeconnexionEnCours] = useState(false);

  async function seDeconnecter() {
    setDeconnexionEnCours(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between gap-3 border-b border-bordure bg-carte px-4 py-3 sm:px-6">
      <div>
        <h1 className="text-lg font-bold text-vert-fonce sm:text-xl">{titre}</h1>
        {sousTitre && <p className="text-xs text-texte-doux sm:text-sm">{sousTitre}</p>}
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-texte-doux sm:inline">{nomUtilisateur}</span>
        <Button variante="fantome" onClick={seDeconnecter} disabled={deconnexionEnCours}>
          Déconnexion
        </Button>
      </div>
    </header>
  );
}
