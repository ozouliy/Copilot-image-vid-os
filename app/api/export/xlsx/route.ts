import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-guard";
import { buildExportWorkbook } from "@/lib/export";

/** Exporte les ventes, charges et le stock du mois (?mois=YYYY-MM) au format Excel — Propriétaire uniquement. */
export async function GET(request: Request) {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const mois = url.searchParams.get("mois") ?? undefined;

  const workbook = await buildExportWorkbook(mois);
  const buffer = await workbook.xlsx.writeBuffer();

  const nomFichier = `gestion-bar-export-${mois ?? new Date().toISOString().slice(0, 7)}.xlsx`;

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nomFichier}"`,
    },
  });
}
