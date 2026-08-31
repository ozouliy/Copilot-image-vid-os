import { ButtonHTMLAttributes, forwardRef } from "react";

type Variante = "primaire" | "secondaire" | "orange" | "danger" | "fantome";

const CLASSES_VARIANTE: Record<Variante, string> = {
  primaire: "bg-vert-fonce text-white hover:bg-[#256428] disabled:bg-vert-fonce/50",
  secondaire: "bg-white text-vert-fonce border border-vert-fonce hover:bg-vert-clair",
  orange: "bg-orange text-white hover:bg-[#e37e00] disabled:bg-orange/50",
  danger: "bg-danger text-white hover:bg-[#b71c1c] disabled:bg-danger/50",
  fantome: "bg-transparent text-texte-doux hover:bg-black/5",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tactile?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variante = "primaire", tactile = false, className = "", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold
        transition-colors disabled:cursor-not-allowed disabled:opacity-60
        ${tactile ? "bouton-tactile" : ""} ${CLASSES_VARIANTE[variante]} ${className}`}
      {...props}
    />
  );
});
