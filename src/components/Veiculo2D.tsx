"use client";
import { useId } from "react";
import { DEGRADES, desenho, idListra, listras, preenchimento, type Cores } from "@/lib/veiculos/desenho";
import { nomePeca, type Categoria, type Vista } from "@/lib/veiculos/tipos";

type Props = { categoria: Categoria; vista: Vista; cores: Cores; selecionada?: string | null; aoTocar?: (chave: string) => void; className?: string; prefixo?: string };

export function Veiculo2D({ categoria, vista, cores, selecionada, aoTocar, className, prefixo = "v" }: Props) {
  const d = desenho(categoria, vista), pre = `${prefixo}${useId().replace(/\W/g, "")}`;
  return (
    <svg viewBox={`0 0 ${d.largura.toFixed(1)} ${d.altura.toFixed(1)}`} className={className} role={aoTocar ? "group" : "img"} aria-label={aoTocar ? "Toque na peça" : "Desenho do veículo"}>
      <defs>
        {Object.entries(DEGRADES).map(([k, [a, b, oa, ob]]) => (
          <linearGradient key={k} id={pre + k} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} stopOpacity={oa ?? 1} />{oa !== undefined && <stop offset=".5" stopColor={b} stopOpacity="0" />}<stop offset="1" stopColor={b} stopOpacity={ob ?? 1} /></linearGradient>
        ))}
        {listras(cores).map(([k, l]) => (
          <pattern key={k} id={pre + k} width={l.length * 9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            {l.map((c, i) => <rect key={i} x={i * 9} width={9.2} height={9} fill={c} />)}
          </pattern>
        ))}
      </defs>
      {d.formas.map((f, i) => {
        const l = f.chave ? cores[f.chave] : undefined, ativa = !!f.chave && f.chave === selecionada;
        return (
          <path key={i} d={f.d} fill={preenchimento(l, f.fundo, pre)} stroke={ativa ? "#d90a12" : f.largura ? f.traco : "none"} strokeWidth={ativa ? 3.5 : f.largura} strokeLinejoin="round" strokeLinecap="round"
            className={aoTocar && f.chave ? "cursor-pointer transition-[filter] hover:brightness-90" : undefined} pointerEvents={f.chave ? undefined : "none"}
            onClick={aoTocar && f.chave ? () => aoTocar(f.chave!) : undefined}>
            {f.chave && <title>{nomePeca(f.chave)}</title>}
          </path>
        );
      })}
    </svg>
  );
}
