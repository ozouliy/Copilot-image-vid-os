import { getSession } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { EcranCaisse } from "@/components/caissiere/EcranCaisse";

export default async function PageCaissiere() {
  const session = await getSession();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar titre="Nouvelle vente" sousTitre="Saisie rapide" nomUtilisateur={session?.nom ?? ""} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 sm:px-6">
        <EcranCaisse />
      </main>
    </div>
  );
}
