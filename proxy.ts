import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/session-token";

// Pages accessibles sans être connecté.
const PUBLIC_PAGE_PATHS = new Set(["/login"]);

// Sections réservées au Propriétaire (pages ET API) — la Caissière n'y a pas accès.
const PROPRIETAIRE_ONLY_PREFIXES = ["/dashboard", "/api/dashboard", "/api/expenses", "/api/users"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Les routes d'authentification gèrent elles-mêmes leur accès (connexion, création du 1er compte...).
  if (pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith("/api/");
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session) {
    if (isApi) {
      return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
    }
    if (PUBLIC_PAGE_PATHS.has(pathname)) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  const accueil = session.role === "CAISSIERE" ? "/caissiere" : "/dashboard";

  // Utilisateur déjà connecté : on l'éloigne de l'écran de connexion et de la racine.
  if (pathname === "/login" || pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = accueil;
    return NextResponse.redirect(url);
  }

  const estZoneProprietaire = PROPRIETAIRE_ONLY_PREFIXES.some((prefixe) => pathname.startsWith(prefixe));
  if (session.role === "CAISSIERE" && estZoneProprietaire) {
    if (isApi) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/caissiere";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
