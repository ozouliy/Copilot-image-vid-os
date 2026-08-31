import { getSession } from "@/lib/auth";
import { getOrCreateSettings } from "@/lib/settings";
import { TopBar } from "@/components/TopBar";
import { NavDashboard } from "@/components/dashboard/NavDashboard";

export default async function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const [session, settings] = await Promise.all([getSession(), getOrCreateSettings()]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar titre={settings.nomBar} sousTitre="Tableau de bord Propriétaire" nomUtilisateur={session?.nom ?? ""} />
      <NavDashboard />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
