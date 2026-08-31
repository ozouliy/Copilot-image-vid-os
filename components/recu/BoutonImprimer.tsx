"use client";

export function BoutonImprimer() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print mt-4 w-full rounded-xl bg-vert-fonce px-4 py-3 font-semibold text-white hover:bg-[#256428]"
    >
      🖨️ Imprimer le reçu
    </button>
  );
}
