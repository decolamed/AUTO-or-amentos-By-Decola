"use client";
import { useMemo, useState } from "react";
import type { VeiculoCatalogo } from "@/lib/orcamento";
import { CATEGORIAS, desenhoDoModelo, grupoDe, GRUPOS, type Categoria, type Grupo } from "@/lib/veiculos/tipos";
import { Dialogo } from "./Dialogo";
import { estilosDo, Miniatura } from "./Miniatura";

const limpo = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const anosDe = (v: { year_from: number | null; year_to: number | null }) => (v.year_from || v.year_to ? `${v.year_from ?? "até"} – ${v.year_to ?? "atual"}`.replace("até –", "até") : "");

export function EscolherVeiculo({ veiculos, aoEscolher, aoFechar }: { veiculos: VeiculoCatalogo[]; aoFechar: () => void; aoEscolher: (v: { brand: string; model: string; category: Categoria }, novo?: boolean) => void }) {
  const [busca, setBusca] = useState(""), [grupo, setGrupo] = useState<Grupo | "">(""), [manual, setManual] = useState(false);
  const [marca, setMarca] = useState(""), [modelo, setModelo] = useState(""), [tipo, setTipo] = useState<Categoria>("hatch");
  const todos = useMemo(() => veiculos.map((v) => ({ ...v, desenho: desenhoDoModelo(v.model, v.category), chave: limpo(`${v.brand} ${v.model}`) })), [veiculos]);
  const lista = useMemo(() => { const b = limpo(busca.trim()); return todos.filter((v) => (!grupo || grupoDe(v.desenho) === grupo) && v.chave.includes(b)); }, [todos, busca, grupo]);
  if (manual) return (
    <Dialogo titulo="Outro veículo" aoFechar={aoFechar} rodape={<button type="button" className="botao w-full" disabled={!marca.trim() || !modelo.trim()} onClick={() => aoEscolher({ brand: marca.trim(), model: modelo.trim(), category: tipo }, true)}>Usar este veículo</button>}>
      <div className="space-y-5">
        <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setManual(false)}>Voltar para a lista</button>
        <div className="grid grid-cols-2 gap-4"><label className="block"><span className="rotulo">Marca</span><input className="campo" maxLength={40} value={marca} onChange={(e) => setMarca(e.target.value)} /></label>
          <label className="block"><span className="rotulo">Modelo</span><input className="campo" maxLength={60} value={modelo} onChange={(e) => setModelo(e.target.value)} /></label></div>
        <p className="font-semibold">Escolha o desenho mais parecido</p>
        {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
          <fieldset key={g}><legend className="rotulo">{GRUPOS[g]}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{estilosDo(g).map((c) => (
              <button key={c} type="button" aria-pressed={tipo === c} onClick={() => setTipo(c)} className={`rounded-xl border p-2 text-sm font-medium leading-tight ${tipo === c ? "border-marca bg-red-50 ring-1 ring-marca" : "border-linha"}`}><Miniatura categoria={c} className="mx-auto mb-1 h-14 w-full" />{CATEGORIAS[c]}</button>
            ))}</div></fieldset>
        ))}
      </div>
    </Dialogo>
  );
  return (
    <Dialogo titulo="Selecionar veículo" aoFechar={aoFechar} rodape={<button type="button" className="botao-claro w-full" onClick={() => { setModelo(busca); setManual(true); }}>Não está na lista</button>}>
      <input type="search" className="campo" placeholder="Buscar marca ou modelo" aria-label="Buscar marca ou modelo" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="-mx-5 my-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {(["", ...Object.keys(GRUPOS)] as (Grupo | "")[]).map((g) => <button key={g} type="button" aria-pressed={grupo === g} className={`aba ${grupo === g ? "aba-ativa" : ""}`} onClick={() => setGrupo(g)}>{g ? GRUPOS[g] : "Todos"}</button>)}
      </div>
      <ul className="space-y-2">
        {lista.map((v) => (
          <li key={v.id}><button type="button" className="flex w-full items-center gap-4 rounded-2xl border border-linha p-3 text-left hover:border-apoio" onClick={() => aoEscolher({ brand: v.brand, model: v.model, category: v.desenho })}>
            <Miniatura categoria={v.desenho} className="h-14 w-28 shrink-0" />
            <span className="flex-1"><span className="block font-semibold">{v.brand} {v.model}</span><span className="text-sm text-apoio">{[CATEGORIAS[v.desenho], anosDe(v)].filter(Boolean).join(", ")}</span></span></button></li>
        ))}
      </ul>
      {!lista.length && <p className="py-6 text-center text-apoio">Nenhum veículo encontrado. Toque em &quot;Não está na lista&quot; e escolha o desenho mais parecido.</p>}
    </Dialogo>
  );
}
