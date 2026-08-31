import { HTMLAttributes } from "react";

export function Carte({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-bordure bg-carte p-5 shadow-sm ${className}`}
      {...props}
    />
  );
}

export function Alerte({
  type = "attention",
  children,
}: {
  type?: "attention" | "erreur" | "succes";
  children: React.ReactNode;
}) {
  const styles = {
    attention: "bg-orange-clair text-[#7a4a00] border-orange/40",
    erreur: "bg-danger-clair text-danger border-danger/40",
    succes: "bg-vert-clair text-vert-fonce border-vert/40",
  }[type];
  return <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${styles}`}>{children}</div>;
}
