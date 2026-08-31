import { getDashboardData } from "@/lib/dashboard";
import { getPrevisionRupture } from "@/lib/stock";
import { formatFcfa } from "@/lib/format";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  GraphiqueCaParCategorie,
  GraphiqueCaParModePaiement,
  GraphiqueChargesParCategorie,
} from "@/components/dashboard/Graphiques";

export default async function PageTableauDeBord() {
  const [donnees, prevision] = await Promise.all([getDashboardData(), getPrevisionRupture()]);
  const { kpis, caParCategorie, chargesParCategorie, caParModePaiement, objectifCaMensuel, progressionObjectifPct } =
    donnees;

  const articlesEnAlerteRupture = prevision.previsions.filter((p) => p.enAlerte);

  const moisEnCours = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold capitalize">{moisEnCours}</h2>
          <p className="text-sm text-texte-doux">Vue d&apos;ensemble du mois en cours</p>
        </div>
        <a
          href="/api/export/xlsx"
          className="inline-flex items-center gap-2 rounded-xl border border-vert-fonce bg-white px-4 py-2.5 font-semibold text-vert-fonce hover:bg-vert-clair"
        >
          📊 Exporter (Excel)
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="CA net du mois" valeur={formatFcfa(kpis.caNet)} accent="vert" />
        <StatCard label="Charges totales" valeur={formatFcfa(kpis.chargesTotales)} accent="orange" />
        <StatCard
          label="Bénéfice net"
          valeur={formatFcfa(kpis.beneficeNet)}
          accent={kpis.beneficeNet >= 0 ? "vert" : "danger"}
        />
        <StatCard
          label="Articles en alerte stock"
          valeur={String(kpis.articlesEnAlerte)}
          accent={kpis.articlesEnAlerte > 0 ? "danger" : "vert"}
        />
      </div>

      {objectifCaMensuel > 0 && (
        <div className="rounded-2xl border border-bordure bg-carte p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-texte-doux">Objectif de CA mensuel</span>
            <span className="font-semibold">
              {formatFcfa(kpis.caNet)} / {formatFcfa(objectifCaMensuel)}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-vert-clair">
            <div
              className="h-full rounded-full bg-vert-fonce transition-all"
              style={{ width: `${progressionObjectifPct ?? 0}%` }}
            />
          </div>
          <p className="mt-1 text-right text-xs text-texte-doux">{progressionObjectifPct ?? 0}% atteint</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GraphiqueCaParCategorie data={caParCategorie} />
        <GraphiqueChargesParCategorie data={chargesParCategorie} />
        <GraphiqueCaParModePaiement data={caParModePaiement} />
      </div>

      <div className="rounded-2xl border border-bordure bg-carte p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-texte-doux">
            Prévision de rupture de stock (seuil : {prevision.seuilJours} jours)
          </h3>
          <span className="text-xs text-texte-doux">Basé sur les ventes des 7 derniers jours</span>
        </div>
        {articlesEnAlerteRupture.length === 0 ? (
          <p className="py-4 text-center text-sm text-texte-doux">Aucun article en risque de rupture.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-bordure text-left text-texte-doux">
                  <th className="py-2 pr-4">Article</th>
                  <th className="py-2 pr-4">Stock actuel</th>
                  <th className="py-2 pr-4">Conso. moy./jour</th>
                  <th className="py-2 pr-4">Jours restants</th>
                </tr>
              </thead>
              <tbody>
                {articlesEnAlerteRupture.map((p) => (
                  <tr key={p.id} className="border-b border-bordure/60 last:border-0">
                    <td className="py-2 pr-4 font-medium">
                      {p.article} <span className="text-texte-doux">({p.categorie})</span>
                    </td>
                    <td className="py-2 pr-4">
                      {p.stockActuel} {p.unite}
                    </td>
                    <td className="py-2 pr-4">{p.consommationMoyenneJour.toFixed(1)}</td>
                    <td className="py-2 pr-4 font-bold text-danger">
                      {p.joursRestants !== null ? p.joursRestants.toFixed(1) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
