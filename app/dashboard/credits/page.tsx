import { GestionCredits } from "@/components/dashboard/GestionCredits";

export default function PageCredits() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">Crédits clients</h2>
        <p className="text-sm text-texte-doux">
          Suivi des ventes réglées en « Crédit client » : qui doit combien, et les remboursements reçus.
        </p>
      </div>
      <GestionCredits />
    </div>
  );
}
