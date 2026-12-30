"use client";
import { desenho, idListra, listras, preenchimento, type Cores } from "@/lib/veiculos/desenho";
import { nomePeca, type Categoria, type Vista } from "@/lib/veiculos/tipos";

type Props = { categoria: Categoria; vista: Vista; cores: Cores; selecionada?: string | null; aoTocar?: (chave: string) => void; className?: string; prefixo?: string };

export function Veiculo2D({ categoria, vista, cores, selecionada, aoTocar, className, prefixo = "v" }: Props) {
  const d = desenho(categoria, vista), id = (l: string[]) => `${prefixo}-${vista}-${idListra(l)}`;
  return (
    <svg viewBox={`0 0 ${d.largura.toFixed(1)} ${d.altura.toFixed(1)}`} className={className} role={aoTocar ? "group" : "img"} aria-label={aoTocar ? "Toque na peça" : "Desenho do veículo"}>
      <defs>
        {listras(cores).map(([k, l]) => (
          <pattern key={k} id={id(l)} width={l.length * 9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            {l.map((c, i) => <rect key={i} x={i * 9} width={9.2} height={9} fill={c} />)}
          </pattern>
        ))}
      </defs>
      {d.formas.map((f, i) => {
        const l = f.chave ? cores[f.chave] : undefined, ativa = !!f.chave && f.chave === selecionada;
        return (
          <path key={i} d={f.d} fill={l && l.length > 1 ? `url(#${id(l)})` : preenchimento(l, f.fundo)} stroke={ativa ? "#d90a12" : f.traco} strokeWidth={ativa ? 4 : f.largura} strokeLinejoin="round"
            className={aoTocar && f.chave ? "cursor-pointer hover:opacity-75" : f.chave ? undefined : "pointer-events-none"}
            onClick={aoTocar && f.chave ? () => aoTocar(f.chave!) : undefined}>
            {f.chave && <title>{nomePeca(f.chave)}</title>}
          </path>
        );
      })}
    </svg>
  );
}
