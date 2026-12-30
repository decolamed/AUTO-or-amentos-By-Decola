"use client";
import { useId, useState } from "react";
import { Icone } from "./Icone";

const PALETA = [
  "#D90A12", "#F05252", "#EA580C", "#F59E0B", "#F5C400", "#84CC16",
  "#15803D", "#10B981", "#0F766E", "#0891B2", "#38BDF8", "#1D6FE8",
  "#1E3A8A", "#4F46E5", "#8B2FE0", "#C026D3", "#DB2777", "#9F1239",
  "#7C4A21", "#A8A29E", "#94A3B8", "#64748B", "#374151", "#111827",
];
type HSL = [number, number, number];

function paraHsl(hex: string): HSL {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, Math.round(l * 100)];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round((d / (1 - Math.abs(2 * l - 1))) * 100), Math.round(l * 100)];
}
function paraHex([h, s, l]: HSL) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round((l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}
/** Marca branca ou preta, a que tiver mais contraste com a cor. */
const contraste = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#111827" : "#FFFFFF"; };

type Props = { valor?: string; inicial?: string; mudar?: (hex: string) => void; name?: string; rotulo: string };
/** Seletor de cores do app, igual em qualquer aparelho. Com `name`, funciona dentro de formulários. */
export function SeletorCor({ valor, inicial = "#D90A12", mudar, name, rotulo }: Props) {
  const [interno, setInterno] = useState(inicial.toUpperCase()), atual = (valor ?? interno).toUpperCase(), naPaleta = PALETA.includes(atual);
  const [aberto, setAberto] = useState(!naPaleta), [hsl, setHsl] = useState<HSL>(() => paraHsl(atual)), [texto, setTexto] = useState<string | null>(null), id = useId();
  const definir = (hex: string, novo?: HSL) => { setInterno(hex); setHsl(novo ?? paraHsl(hex)); mudar?.(hex); };
  const ajustar = (i: number, v: number) => { const n = [...hsl] as HSL; n[i] = v; definir(paraHex(n), n); };
  const [h, s, l] = hsl;
  const trilhas: [string, number, number, number, string][] = [
    ["Cor", h, 0, 359, "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"],
    ["Intensidade", s, 0, 100, `linear-gradient(90deg,hsl(${h} 0% ${l}%),hsl(${h} 100% ${l}%))`],
    ["Claro ou escuro", l, 8, 92, `linear-gradient(90deg,hsl(${h} ${s}% 8%),hsl(${h} ${s}% 50%),hsl(${h} ${s}% 92%))`],
  ];
  return (
    <div role="group" aria-label={rotulo} className="rounded-2xl border border-linha bg-white p-4">
      {name && <input type="hidden" name={name} value={atual} />}
      <div className="grid grid-cols-6 gap-2.5">
        {PALETA.map((c) => (
          <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={c === atual} onClick={() => { definir(c); setTexto(null); }}
            className={`grid aspect-square w-full max-w-13 place-items-center justify-self-center rounded-full transition-transform active:scale-90 ${c === atual ? "ring-3 ring-tinta ring-offset-2" : "hover:scale-105"}`} style={{ background: c, color: contraste(c) }}>
            {c === atual && <Icone nome="certo" grosso className="size-5" />}</button>
        ))}
      </div>
      <button type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)} className="mt-4 flex min-h-12 w-full items-center gap-3 rounded-xl bg-fundo px-3 text-left font-semibold">
        <span className="size-8 shrink-0 rounded-lg border border-black/10" style={{ background: atual }} /><span className="flex-1">Criar minha cor</span><Icone nome="seta" className={`size-5 transition-transform ${aberto ? "-rotate-90" : "rotate-90"}`} /></button>
      {aberto && (
        <div id={id} className="mt-4 space-y-4">
          {trilhas.map(([nome, v, min, max, fundo], i) => (
            <label key={nome} className="block"><span className="rotulo">{nome}</span>
              <input type="range" min={min} max={max} value={v} onChange={(e) => { ajustar(i, Number(e.target.value)); setTexto(null); }} className="trilha-cor" style={{ backgroundImage: fundo, "--cor": i === 0 ? `hsl(${h} 100% 50%)` : atual } as React.CSSProperties} /></label>
          ))}
          <label className="flex items-center justify-between gap-3"><span className="text-sm font-medium">Código da cor</span>
            <input className="campo max-w-36 text-center uppercase tabular-nums" maxLength={7} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={texto ?? atual}
              onChange={(e) => { const t = `#${e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 6)}`.toUpperCase(); setTexto(t); if (t.length === 7) definir(t); }} onBlur={() => setTexto(null)} /></label>
        </div>
      )}
    </div>
  );
}
