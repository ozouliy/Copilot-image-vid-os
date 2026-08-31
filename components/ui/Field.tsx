import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

interface ChampProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function Champ({ label, children, className = "" }: ChampProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium text-texte-doux">{label}</span>
      {children}
    </label>
  );
}

const classesEntree =
  "w-full rounded-xl border border-bordure bg-white px-3.5 py-2.5 text-base text-foreground " +
  "focus:border-vert focus:outline-none focus:ring-2 focus:ring-vert/30 disabled:bg-gray-100";

export function Entree({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${classesEntree} ${className}`} {...props} />;
}

export function Selection({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${classesEntree} ${className}`} {...props}>
      {children}
    </select>
  );
}
