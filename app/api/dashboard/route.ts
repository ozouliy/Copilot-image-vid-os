import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-guard";
import { getDashboardData } from "@/lib/dashboard";

/** Agrège les indicateurs du tableau de bord Propriétaire pour un mois donné (?mois=YYYY-MM). */
export async function GET(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const mois = url.searchParams.get("mois") ?? undefined;
  const data = await getDashboardData(mois);
  return NextResponse.json(data);
}
