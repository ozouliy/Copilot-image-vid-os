import { prisma } from "@/lib/prisma";
import type { ClientDTO } from "@/lib/types";

/**
 * Liste les clients avec leur solde dû (somme des ventes à crédit non remboursées) :
 * solde = total des transactions "Crédit client" du client − total de ses remboursements.
 */
export async function getClientsAvecSolde(options?: { actifsSeulement?: boolean }): Promise<ClientDTO[]> {
  const clients = await prisma.client.findMany({
    where: options?.actifsSeulement ? { actif: true } : undefined,
    orderBy: { nom: "asc" },
    include: {
      transactions: { where: { modePaiement: "CREDIT_CLIENT" }, select: { caBrutTotal: true } },
      remboursements: { select: { montant: true } },
    },
  });

  return clients.map((c) => {
    const totalCredit = c.transactions.reduce((acc, t) => acc + t.caBrutTotal, 0);
    const totalRembourse = c.remboursements.reduce((acc, r) => acc + r.montant, 0);
    return {
      id: c.id,
      nom: c.nom,
      telephone: c.telephone,
      actif: c.actif,
      soldeDu: Math.max(0, totalCredit - totalRembourse),
    };
  });
}
