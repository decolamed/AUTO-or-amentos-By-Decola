"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Cores } from "@/lib/veiculos/desenho";
import { VISTAS, type Categoria, type Vista } from "@/lib/veiculos/tipos";
import { Veiculo2D } from "./Veiculo2D";

const Veiculo3D = dynamic(() => import("./Veiculo3D"), { ssr: false, loading: () => <div className="grid h-72 place-items-center rounded-2xl bg-grafite text-white sm:h-96">Carregando 3D…</div> });

export function MapaVeiculo({ categoria, cores, selecionada, aoTocar }: { categoria: Categoria; cores: Cores; selecionada?: string | null; aoTocar?: (c: string) => void }) {
  const [vista, setVista] = useState<Vista>("esquerda"), [tresD, setTresD] = useState(false), [falhou, setFalhou] = useState(false);
  const marcadas = Object.keys(cores).length > 0;
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-fundo p-1" role="group" aria-label="Tipo de visualização">
        {[["2D (vistas)", false], ["3D (interativo)", true]].map(([n, v]) => (
          <button key={String(n)} type="button" aria-pressed={tresD === v} disabled={v === true && falhou} onClick={() => setTresD(v as boolean)}
            className={`min-h-11 rounded-xl text-sm font-semibold disabled:opacity-50 ${tresD === v ? "bg-marca text-white" : ""}`}>{n}</button>
        ))}
      </div>
      {falhou && <p className="mb-2 text-sm text-apoio">Este aparelho não conseguiu abrir o 3D. Use as vistas 2D.</p>}
      {tresD ? <Veiculo3D categoria={categoria} cores={cores} aoTocar={aoTocar} aoFalhar={() => { setTresD(false); setFalhou(true); }} /> : (
        <>
          <Veiculo2D categoria={categoria} vista={vista} cores={cores} selecionada={selecionada} aoTocar={aoTocar} prefixo="g" className="mx-auto h-52 w-full sm:h-64 xl:h-80" />
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {(Object.keys(VISTAS) as Vista[]).map((v) => (
              <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className={`flex min-h-16 flex-col items-center justify-end gap-1 rounded-xl border bg-white p-1.5 text-[11px] font-medium leading-tight ${vista === v ? "border-marca ring-1 ring-marca" : "border-linha"}`}>
                <Veiculo2D categoria={categoria} vista={v} cores={cores} prefixo="m" className="h-8 w-full" />
                {VISTAS[v].replace("Lateral", "Lado").replace("esquerda", "esq.").replace("direita", "dir.")}
              </button>
            ))}
          </div>
        </>
      )}
      {aoTocar && !marcadas && <p className="mt-3 text-center text-sm text-apoio">Toque na peça para adicionar serviços.</p>}
    </div>
  );
}
