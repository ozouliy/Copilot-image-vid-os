import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOrCreateSettings } from "@/lib/settings";
import { formatDate, formatFcfa, formatHeure, labelModePaiement } from "@/lib/format";
import { BoutonImprimer } from "@/components/recu/BoutonImprimer";

type Params = { params: Promise<{ id: string }> };

export default async function PageRecu({ params }: Params) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      lignes: { include: { article: { select: { article: true, unite: true } } } },
      caissiere: { select: { nom: true } },
      client: { select: { nom: true } },
    },
  });

  if (!transaction) notFound();
  // Une caissière ne peut consulter que ses propres reçus ; le Propriétaire voit tout.
  if (session.role === "CAISSIERE" && transaction.caissiereId !== session.userId) notFound();

  const settings = await getOrCreateSettings();
  const numero = transaction.id.slice(-8).toUpperCase();

  return (
    <div className="flex min-h-screen justify-center bg-background px-4 py-8">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          @page { size: 80mm auto; margin: 4mm; }
          body { background: white !important; }
        }
      `}</style>

      <div className="w-full max-w-xs">
        <div className="rounded-2xl border border-bordure bg-white p-5 font-mono text-sm shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <div className="mb-3 text-center">
            <p className="text-base font-bold">{settings.nomBar}</p>
            <p className="text-xs text-texte-doux">Reçu de vente n° {numero}</p>
          </div>
          <div className="border-t border-dashed border-bordure pt-2 text-xs text-texte-doux">
            <p>Date : {formatDate(transaction.date)} à {formatHeure(transaction.date)}</p>
            <p>Servi par : {transaction.caissiere.nom}</p>
            {transaction.client && <p>Client (crédit) : {transaction.client.nom}</p>}
          </div>

          <div className="my-3 border-t border-dashed border-bordure" />

          <table className="w-full text-xs">
            <tbody>
              {transaction.lignes.map((l) => (
                <tr key={l.id}>
                  <td className="py-1 align-top">
                    {l.article.article}
                    <br />
                    <span className="text-texte-doux">
                      {l.quantite} {l.article.unite} × {formatFcfa(l.prixUnitaire)}
                    </span>
                  </td>
                  <td className="py-1 text-right align-top font-semibold">{formatFcfa(l.caBrut)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="my-3 border-t border-dashed border-bordure" />

          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span>{formatFcfa(transaction.caBrutTotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-xs text-texte-doux">
            <span>Mode de paiement</span>
            <span>{labelModePaiement(transaction.modePaiement)}</span>
          </div>

          <p className="mt-4 text-center text-xs text-texte-doux">Merci de votre visite !</p>
        </div>

        <BoutonImprimer />
      </div>
    </div>
  );
}
