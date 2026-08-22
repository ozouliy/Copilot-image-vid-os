import { GestionStock } from "@/components/dashboard/GestionStock";

export default function PageStock() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">Stock</h2>
        <p className="text-sm text-texte-doux">
          Le stock est décrémenté automatiquement à chaque vente saisie par une caissière.
        </p>
      </div>
      <GestionStock />
    </div>
  );
}
