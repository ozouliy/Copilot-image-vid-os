import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// Filet de sécurité : proxy.ts redirige déjà "/" avant d'arriver ici,
// mais on garde ce fallback au cas où la route serait atteinte directement.
export default async function Home() {
  const session = await getSession();
  redirect(session ? (session.role === "CAISSIERE" ? "/caissiere" : "/dashboard") : "/login");
}
