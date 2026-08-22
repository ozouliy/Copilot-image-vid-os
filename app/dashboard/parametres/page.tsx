import { GestionParametres } from "@/components/dashboard/GestionParametres";

export default function PageParametres() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">Paramètres</h2>
        <p className="text-sm text-texte-doux">Informations générales et catégories personnalisables.</p>
      </div>
      <GestionParametres />
    </div>
  );
}
