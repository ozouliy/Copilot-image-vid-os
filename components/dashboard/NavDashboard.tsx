"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ONGLETS = [
  { href: "/dashboard", label: "Tableau de bord" },
  { href: "/dashboard/stock", label: "Stock" },
  { href: "/dashboard/charges", label: "Charges" },
  { href: "/dashboard/credits", label: "Crédits clients" },
  { href: "/dashboard/comptes", label: "Comptes caissières" },
  { href: "/dashboard/parametres", label: "Paramètres" },
];

export function NavDashboard() {
  const pathname = usePathname();

  return (
    <nav className="overflow-x-auto border-b border-bordure bg-carte px-4 sm:px-6">
      <ul className="flex min-w-max gap-1 py-2">
        {ONGLETS.map((onglet) => {
          const actif = onglet.href === "/dashboard" ? pathname === onglet.href : pathname.startsWith(onglet.href);
          return (
            <li key={onglet.href}>
              <Link
                href={onglet.href}
                className={`inline-block rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  actif ? "bg-vert-fonce text-white" : "text-texte-doux hover:bg-vert-clair"
                }`}
              >
                {onglet.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
