import { GestionComptes } from "@/components/dashboard/GestionComptes";

export default function PageComptes() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">Comptes caissières</h2>
        <p className="text-sm text-texte-doux">
          Créez un compte par caissière. Chaque caissière se connecte avec son identifiant et son code PIN.
        </p>
      </div>
      <GestionComptes />
    </div>
  );
}
