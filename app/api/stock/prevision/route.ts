import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-guard";
import { getPrevisionRupture } from "@/lib/stock";

export async function GET() {
  const auth = await requireSession(["PROPRIETAIRE"]);
  if (!auth.ok) return auth.response;

  const data = await getPrevisionRupture();
  return NextResponse.json(data);
}
