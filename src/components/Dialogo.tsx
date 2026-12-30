"use client";
import { useEffect, useRef } from "react";

export function Dialogo({ titulo, aoFechar, children, rodape }: { titulo: string; aoFechar: () => void; children: React.ReactNode; rodape?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = antes; };
  }, []);
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      className="m-0 mt-auto h-[94dvh] w-full max-w-none rounded-t-3xl bg-white p-0 text-tinta sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:max-w-xl sm:rounded-3xl">
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-center justify-between gap-3 bg-carvao py-2 pl-5 pr-2 text-white">
          <h2 className="font-titulo text-xl font-bold">{titulo}</h2>
          <button type="button" onClick={aoFechar} className="min-h-11 rounded-xl px-4 text-sm font-semibold">Fechar</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {rodape && <footer className="border-t border-linha p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{rodape}</footer>}
      </div>
    </dialog>
  );
}
