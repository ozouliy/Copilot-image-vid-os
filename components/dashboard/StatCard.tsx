export function StatCard({
  label,
  valeur,
  accent = "vert",
  detail,
}: {
  label: string;
  valeur: string;
  accent?: "vert" | "orange" | "danger";
  detail?: string;
}) {
  const couleurs = {
    vert: "text-vert-fonce",
    orange: "text-orange",
    danger: "text-danger",
  }[accent];

  return (
    <div className="rounded-2xl border border-bordure bg-carte p-5 shadow-sm">
      <p className="text-sm font-medium text-texte-doux">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${couleurs}`}>{valeur}</p>
      {detail && <p className="mt-1 text-xs text-texte-doux">{detail}</p>}
    </div>
  );
}
