"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Champ, Entree, Selection } from "@/components/ui/Field";
import { Carte, Alerte } from "@/components/ui/Card";
import { formatFcfa, formatHeure, labelModePaiement, MODES_PAIEMENT } from "@/lib/format";
import type { ArticleStockDTO, ClientDTO, ModePaiement, TransactionDTO } from "@/lib/types";

interface LignePanier {
  cle: string;
  articleId: string;
  article: string;
  unite: string;
  quantite: number;
  prixUnitaire: number;
}

export function EcranCaisse() {
  const [articles, setArticles] = useState<ArticleStockDTO[]>([]);
  const [ventesDuJour, setVentesDuJour] = useState<TransactionDTO[]>([]);
  const [clients, setClients] = useState<ClientDTO[]>([]);
  const [chargement, setChargement] = useState(true);

  const [categorie, setCategorie] = useState("");
  const [articleId, setArticleId] = useState("");
  const [quantite, setQuantite] = useState("1");
  const [prixUnitaire, setPrixUnitaire] = useState("0");

  const [panier, setPanier] = useState<LignePanier[]>([]);
  const [modePaiement, setModePaiement] = useState<ModePaiement>("ESPECES");
  const [clientId, setClientId] = useState("");
  const [nouveauClientNom, setNouveauClientNom] = useState("");
  const [nouveauClientTelephone, setNouveauClientTelephone] = useState("");
  const [creationClient, setCreationClient] = useState(false);

  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [derniereVenteId, setDerniereVenteId] = useState<string | null>(null);

  const premierChargement = useRef(true);

  async function chargerDonnees() {
    const [resArticles, resVentes, resClients] = await Promise.all([
      fetch("/api/stock"),
      fetch("/api/sales"),
      fetch("/api/clients?actifs=1"),
    ]);
    const dataArticles = await resArticles.json();
    const dataVentes = await resVentes.json();
    const dataClients = await resClients.json();
    const nouveauxArticles: ArticleStockDTO[] = dataArticles.articles ?? [];
    setArticles(nouveauxArticles);
    setVentesDuJour(dataVentes.ventes ?? []);
    setClients(dataClients.clients ?? []);

    if (premierChargement.current) {
      premierChargement.current = false;
      const premier = nouveauxArticles[0];
      if (premier) {
        setCategorie(premier.categorie);
        setArticleId(premier.id);
        setPrixUnitaire(String(premier.prixVente));
      }
    }
  }

  useEffect(() => {
    chargerDonnees().finally(() => setChargement(false));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.categorie))).sort((a, b) => a.localeCompare(b)),
    [articles],
  );
  const articlesFiltres = useMemo(
    () => articles.filter((a) => a.categorie === categorie),
    [articles, categorie],
  );
  const articleSelectionne = articles.find((a) => a.id === articleId);

  function choisirCategorie(cat: string) {
    setCategorie(cat);
    const premier = articles.find((a) => a.categorie === cat);
    setArticleId(premier?.id ?? "");
    setPrixUnitaire(premier ? String(premier.prixVente) : "0");
  }

  function choisirArticle(id: string) {
    setArticleId(id);
    const article = articles.find((a) => a.id === id);
    if (article) setPrixUnitaire(String(article.prixVente));
  }

  const quantiteNum = Number(quantite) || 0;
  const prixNum = Number(prixUnitaire) || 0;

  function ajouterAuPanier() {
    if (!articleSelectionne || quantiteNum <= 0 || prixNum < 0) return;
    setPanier((p) => [
      ...p,
      {
        cle: `${articleSelectionne.id}-${Date.now()}`,
        articleId: articleSelectionne.id,
        article: articleSelectionne.article,
        unite: articleSelectionne.unite,
        quantite: quantiteNum,
        prixUnitaire: prixNum,
      },
    ]);
    setQuantite("1");
  }

  function retirerDuPanier(cle: string) {
    setPanier((p) => p.filter((l) => l.cle !== cle));
  }

  const totalPanier = panier.reduce((acc, l) => acc + l.quantite * l.prixUnitaire, 0);

  const totalJourBrut = ventesDuJour.reduce((acc, v) => acc + v.caBrutTotal, 0);
  const totalJourNet = ventesDuJour.reduce((acc, v) => acc + v.caNetTotal, 0);

  async function creerClient() {
    const nom = nouveauClientNom.trim();
    if (!nom) return;
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom, telephone: nouveauClientTelephone.trim() || undefined }),
    });
    const data = await res.json();
    if (res.ok) {
      setClients((c) => [...c, data.client]);
      setClientId(data.client.id);
      setNouveauClientNom("");
      setNouveauClientTelephone("");
      setCreationClient(false);
    }
  }

  async function validerVente(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setDerniereVenteId(null);

    if (panier.length === 0) {
      setErreur("Le panier est vide : ajoutez au moins un article.");
      return;
    }
    if (modePaiement === "CREDIT_CLIENT" && !clientId) {
      setErreur("Choisissez (ou créez) le client pour une vente à crédit.");
      return;
    }

    setEnvoi(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lignes: panier.map((l) => ({
            articleId: l.articleId,
            quantite: l.quantite,
            prixUnitaire: l.prixUnitaire,
          })),
          modePaiement,
          clientId: modePaiement === "CREDIT_CLIENT" ? clientId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErreur(data.error ?? "Impossible d'enregistrer la vente.");
        return;
      }
      setDerniereVenteId(data.vente.id);
      setPanier([]);
      setModePaiement("ESPECES");
      setClientId("");
      await chargerDonnees();
    } catch {
      setErreur("Erreur réseau, veuillez réessayer.");
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) {
    return <p className="py-10 text-center text-texte-doux">Chargement…</p>;
  }

  if (articles.length === 0) {
    return (
      <Alerte type="attention">
        Aucun article en stock pour le moment. Demandez au Propriétaire d&apos;ajouter des articles
        depuis le tableau de bord.
      </Alerte>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={validerVente} className="flex flex-col gap-4">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        {derniereVenteId && (
          <Alerte type="succes">
            Vente enregistrée !{" "}
            <a
              href={`/recu/${derniereVenteId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              🧾 Voir / imprimer le reçu
            </a>
          </Alerte>
        )}

        <Champ label="Catégorie">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => choisirCategorie(cat)}
                className={`bouton-tactile rounded-xl border px-4 font-semibold transition-colors ${
                  cat === categorie
                    ? "border-vert-fonce bg-vert-fonce text-white"
                    : "border-bordure bg-white text-foreground hover:bg-vert-clair"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </Champ>

        <Champ label="Article">
          <Selection
            value={articleId}
            onChange={(e) => choisirArticle(e.target.value)}
            className="bouton-tactile"
          >
            {articlesFiltres.map((a) => (
              <option key={a.id} value={a.id}>
                {a.article} ({a.unite}) — stock : {a.stockActuel}
              </option>
            ))}
          </Selection>
        </Champ>

        <div className="grid grid-cols-2 gap-3">
          <Champ label="Quantité">
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setQuantite(String(Math.max(1, quantiteNum - 1)))}
                className="bouton-tactile w-12 rounded-xl border border-bordure bg-white text-xl font-bold hover:bg-vert-clair"
                aria-label="Diminuer la quantité"
              >
                −
              </button>
              <Entree
                value={quantite}
                onChange={(e) => setQuantite(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                className="bouton-tactile text-center text-lg font-semibold"
              />
              <button
                type="button"
                onClick={() => setQuantite(String(quantiteNum + 1))}
                className="bouton-tactile w-12 rounded-xl border border-bordure bg-white text-xl font-bold hover:bg-vert-clair"
                aria-label="Augmenter la quantité"
              >
                +
              </button>
            </div>
          </Champ>

          <Champ label="Prix unitaire (FCFA)">
            <Entree
              value={prixUnitaire}
              onChange={(e) => setPrixUnitaire(e.target.value.replace(/[^\d.]/g, ""))}
              inputMode="decimal"
              className="bouton-tactile text-lg font-semibold"
            />
          </Champ>
        </div>

        <Button type="button" variante="secondaire" tactile onClick={ajouterAuPanier}>
          + Ajouter au panier
        </Button>

        <div>
          <p className="mb-2 text-sm font-medium text-texte-doux">
            Panier {panier.length > 0 && `(${panier.length} article${panier.length > 1 ? "s" : ""})`}
          </p>
          {panier.length === 0 ? (
            <p className="rounded-xl border border-dashed border-bordure px-4 py-6 text-center text-sm text-texte-doux">
              Le panier est vide. Ajoutez un ou plusieurs articles ci-dessus.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {panier.map((l) => (
                <li
                  key={l.cle}
                  className="flex items-center justify-between rounded-xl border border-bordure bg-white px-4 py-2.5"
                >
                  <div>
                    <p className="font-semibold">
                      {l.article} × {l.quantite} {l.unite}
                    </p>
                    <p className="text-xs text-texte-doux">{formatFcfa(l.prixUnitaire)} / unité</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-vert-fonce">{formatFcfa(l.quantite * l.prixUnitaire)}</p>
                    <button
                      type="button"
                      onClick={() => retirerDuPanier(l.cle)}
                      className="text-xl font-bold text-danger"
                      aria-label="Retirer du panier"
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {panier.length > 0 && (
          <>
            <Champ label="Mode de paiement">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MODES_PAIEMENT.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setModePaiement(m.value)}
                    className={`bouton-tactile rounded-xl border px-3 font-semibold transition-colors ${
                      modePaiement === m.value
                        ? "border-orange bg-orange text-white"
                        : "border-bordure bg-white text-foreground hover:bg-orange-clair"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </Champ>

            {modePaiement === "CREDIT_CLIENT" && (
              <Carte className="flex flex-col gap-3 bg-orange-clair/40">
                <Champ label="Client">
                  <Selection value={clientId} onChange={(e) => setClientId(e.target.value)} className="bouton-tactile">
                    <option value="">— Choisir un client —</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom} {c.soldeDu > 0 ? `(doit déjà ${formatFcfa(c.soldeDu)})` : ""}
                      </option>
                    ))}
                  </Selection>
                </Champ>
                {creationClient ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <Champ label="Nom du nouveau client" className="flex-1">
                      <Entree value={nouveauClientNom} onChange={(e) => setNouveauClientNom(e.target.value)} />
                    </Champ>
                    <Champ label="Téléphone (optionnel)" className="flex-1">
                      <Entree value={nouveauClientTelephone} onChange={(e) => setNouveauClientTelephone(e.target.value)} />
                    </Champ>
                    <Button type="button" variante="secondaire" onClick={creerClient}>
                      Créer
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCreationClient(true)}
                    className="self-start text-sm font-semibold text-vert-fonce underline"
                  >
                    + Nouveau client
                  </button>
                )}
              </Carte>
            )}

            <Carte className="flex items-center justify-between bg-vert-clair">
              <p className="text-sm text-texte-doux">Total du panier</p>
              <p className="text-xl font-bold text-vert-fonce">{formatFcfa(totalPanier)}</p>
            </Carte>

            <Button type="submit" tactile disabled={envoi} className="text-lg">
              {envoi ? "Enregistrement…" : "✓ Valider la vente"}
            </Button>
          </>
        )}
      </form>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">Mes ventes du jour</h2>
          <span className="text-sm text-texte-doux">{ventesDuJour.length} vente(s)</span>
        </div>

        <Carte className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-texte-doux">Total brut</p>
            <p className="font-bold">{formatFcfa(totalJourBrut)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-texte-doux">Total net</p>
            <p className="font-bold">{formatFcfa(totalJourNet)}</p>
          </div>
        </Carte>

        <ul className="flex flex-col gap-2">
          {ventesDuJour.map((v) => (
            <li
              key={v.id}
              className="flex items-center justify-between rounded-xl border border-bordure bg-carte px-4 py-3"
            >
              <div>
                <p className="font-semibold">
                  {v.lignes.length === 1
                    ? `${v.lignes[0].article.article} × ${v.lignes[0].quantite}`
                    : `${v.lignes.length} articles`}
                </p>
                <p className="text-xs text-texte-doux">
                  {formatHeure(v.date)} · {v.client ? `Crédit — ${v.client.nom}` : labelModePaiement(v.modePaiement)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-bold text-vert-fonce">{formatFcfa(v.caBrutTotal)}</p>
                <a
                  href={`/recu/${v.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg"
                  aria-label="Voir le reçu"
                  title="Voir le reçu"
                >
                  🧾
                </a>
              </div>
            </li>
          ))}
          {ventesDuJour.length === 0 && (
            <p className="py-4 text-center text-sm text-texte-doux">Aucune vente saisie pour le moment.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
