"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatFcfa, labelModePaiement } from "@/lib/format";

const PALETTE = ["#2E7D32", "#FB8C00", "#43A047", "#FFB74D", "#81C784", "#EF6C00", "#A5D6A7", "#FFA726"];

function ConteneurGraphique({
  titre,
  children,
  vide,
}: {
  titre: string;
  children: React.ReactNode;
  vide: boolean;
}) {
  return (
    <div className="rounded-2xl border border-bordure bg-carte p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-texte-doux">{titre}</h3>
      {vide ? (
        <p className="flex h-56 items-center justify-center text-sm text-texte-doux">
          Pas encore de données ce mois-ci.
        </p>
      ) : (
        <div className="h-56 w-full">{children}</div>
      )}
    </div>
  );
}

function formaterValeur(v: number | string | undefined): string {
  return formatFcfa(typeof v === "number" ? v : Number(v ?? 0));
}

export function GraphiqueCaParCategorie({ data }: { data: { categorie: string; total: number }[] }) {
  return (
    <ConteneurGraphique titre="CA net par catégorie" vide={data.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e2" />
          <XAxis dataKey="categorie" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} width={70} tickFormatter={(v) => formatFcfa(v)} />
          <Tooltip formatter={(v) => formaterValeur(v as number)} />
          <Bar dataKey="total" radius={[6, 6, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ConteneurGraphique>
  );
}

export function GraphiqueChargesParCategorie({ data }: { data: { categorie: string; total: number }[] }) {
  return (
    <ConteneurGraphique titre="Répartition des charges" vide={data.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="total" nameKey="categorie" innerRadius={45} outerRadius={80} paddingAngle={2}>
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => formaterValeur(v as number)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </ConteneurGraphique>
  );
}

export function GraphiqueCaParModePaiement({ data }: { data: { mode: string; total: number }[] }) {
  const donnees = data.map((d) => ({ ...d, label: labelModePaiement(d.mode) }));
  return (
    <ConteneurGraphique titre="CA brut par mode de paiement" vide={data.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={donnees} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8e2" />
          <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => formatFcfa(v)} />
          <YAxis type="category" dataKey="label" tick={{ fontSize: 12 }} width={110} />
          <Tooltip formatter={(v) => formaterValeur(v as number)} />
          <Bar dataKey="total" radius={[0, 6, 6, 0]}>
            {donnees.map((_, i) => (
              <Cell key={i} fill={PALETTE[(i + 2) % PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ConteneurGraphique>
  );
}
