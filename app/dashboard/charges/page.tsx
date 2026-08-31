import { GestionCharges } from "@/components/dashboard/GestionCharges";

export default function PageCharges() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">Charges</h2>
        <p className="text-sm text-texte-doux">Loyer, salaires, achats, électricité… du mois en cours.</p>
      </div>
      <GestionCharges />
    </div>
  );
}
