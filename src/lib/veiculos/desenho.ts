import { carro, type Material, type Ponto } from "./geometria";
import type { Categoria, Vista } from "./tipos";

export type Cores = Record<string, string[]>;
/** fundo começado por "@" é um degradê definido em DEGRADES. */
export type Forma = { chave: string | null; d: string; fundo: string; traco: string; largura: number };
export type Desenho = { largura: number; altura: number; formas: Forma[] };

export const DEGRADES: Record<string, [string, string, number?, number?]> = {
  lata: ["#ffffff", "#e3e7ec"], vidro: ["#46586a", "#8ea3b4"], farol: ["#ffffff", "#cfdbe6"], lanterna: ["#d3363d", "#f0857f"],
  corpo: ["#ffffff", "#0b1220", 0.2, 0.2],
};
const BASE: Record<Material, string> = { lata: "@lata", vidro: "@vidro", farol: "@farol", lanterna: "@lanterna", preto: "#33383f", placa: "#f5f6f8", cromo: "#767d88" };
const TRACO = "#2a2f37", M = 14;
const cache = new Map<string, Desenho>();

/** Contorno convexo visto de frente (eixos z e y). */
function envoltoria(pts: Ponto[]) {
  const o = [...pts].sort((a, b) => a[2] - b[2] || a[1] - b[1]);
  const meio = (l: Ponto[]) => {
    const r: Ponto[] = [];
    for (const p of l) {
      while (r.length > 1) { const [a, b] = r.slice(-2); if ((b[2] - a[2]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[2] - a[2]) > 0) break; r.pop(); }
      r.push(p);
    }
    return r.slice(0, -1);
  };
  return [...meio(o), ...meio(o.reverse())];
}
type Item = { ordem: number; chave: string | null; pts: [number, number][]; fundo: string; largura: number; aberto?: boolean; traco?: string };

/** Formas de uma vista, já ordenadas de trás para a frente. */
export function desenho(cat: Categoria, vista: Vista): Desenho {
  const id = `${cat}/${vista}`, pronto = cache.get(id);
  if (pronto) return pronto;
  const c = carro(cat), lateral = vista === "esquerda" || vista === "direita", sinal = vista === "esquerda" ? 1 : -1;
  const projetar = ([x, y, z]: Ponto): [number, number] =>
    vista === "esquerda" ? [x, -y] : vista === "direita" ? [-x, -y] : vista === "frente" ? [z, -y] : vista === "traseira" ? [-z, -y] : [x, z];
  const lista: Item[] = [], ordem = ([x, y]: Ponto) => (vista === "frente" ? -x : vista === "traseira" ? x : y);
  const circulo = (x: number, y: number, r: number, ry = r, n = 48) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + ry * Math.sin((i / n) * 2 * Math.PI)] as [number, number]);

  if (lateral) {
    lista.push({ ordem: -9, chave: null, pts: circulo(vista === "esquerda" ? c.L / 2 : -c.L / 2, -1, c.L * 0.5, 5), fundo: "rgba(15,20,30,.16)", largura: 0 });
    const [a, b] = [c.rodas[0].x - 40, c.rodas[1].x + 40];
    lista.push({ ordem: -8, chave: null, pts: ([[a, c.piso + 5, 0], [a, c.piso + 50, 0], [b, c.piso + 50, 0], [b, c.piso + 5, 0]] as Ponto[]).map(projetar), fundo: "#1b1e23", largura: 0 });
  } else if (vista !== "topo") {
    const w = c.W / 2 - 4;
    lista.push({ ordem: -2e6, chave: null, pts: circulo(0, -1, c.W * 0.54, 4), fundo: "rgba(15,20,30,.16)", largura: 0 });
    lista.push({ ordem: -1e6, chave: null, pts: [[-w, -c.piso - 40], [w, -c.piso - 40], [w, -c.piso + 4], [-w, -c.piso + 4]], fundo: "#1b1e23", largura: 0 });
  }
  for (const q of c.paineis) {
    if (!q.vistas.includes(vista)) continue;
    const u = q.malha.length - 1, v = q.malha[0].length - 1, cruza = q.vistas.includes("esquerda") && q.vistas.includes("direita");
    let contorno: Ponto[];
    if (lateral && cruza) {
      // Visto de lado, um painel que atravessa o carro vira a faixa entre o centro e a borda.
      const borda = q.malha[0][0][2] * sinal > q.malha[u][0][2] * sinal ? q.malha[0] : q.malha[u];
      contorno = [...q.malha[Math.round(u / 2)], ...[...borda].reverse()];
    } else if (q.chave === "teto" && q.capa && vista !== "topo") contorno = envoltoria(q.malha.flat());
    else contorno = [...q.malha.map((l) => l[0]), ...q.malha[u].slice(1), ...q.malha.map((l) => l[v]).reverse().slice(1), ...[...q.malha[0]].reverse().slice(1, -1)];
    const todos = q.malha.flat(), media = todos.reduce((a, p) => a + ordem(p), 0) / todos.length;
    lista.push({ ordem: (lateral ? (cruza ? 0 : 1) : media) + (q.decorativo ? (lateral ? 6 : 300) : 0), chave: q.decorativo ? null : q.chave, pts: contorno.map(projetar), fundo: BASE[q.material], largura: q.decorativo ? 0.6 : 1.15 });
  }
  for (const l of c.linhas) if (l.vistas.includes(vista)) lista.push({ ordem: lateral ? 5 : vista === "topo" ? 250 : 299, chave: null, pts: l.pts.map(projetar), fundo: "none", largura: 0.9, aberto: true, traco: "rgba(40,48,60,.45)" });
  if (lateral) {
    // Sombreado do corpo e reflexo nos vidros, por cima das cores
    lista.push({ ordem: 3, chave: null, pts: c.contorno.map(([x, y]) => projetar([x, y, 0])), fundo: "@corpo", largura: 0 });
    for (const q of c.paineis) if (q.material === "vidro" && q.vistas[0] === vista && q.chave.startsWith("vidro")) {
      const n = q.malha.length - 1, em = (k: number, j: number) => { const l = q.malha[Math.min(n, Math.max(0, Math.round(k * n)))], a = l[0], b = l[l.length - 1]; return projetar([a[0], a[1] + (b[1] - a[1]) * j, 0]); };
      lista.push({ ordem: 4, chave: null, pts: [em(0.42, 0.02), em(0.6, 0.02), em(0.78, 0.96), em(0.6, 0.96)], fundo: "rgba(255,255,255,.2)", largura: 0 });
    }
  }
  for (const r of c.rodas) {
    if (lateral && Math.sign(r.z) === sinal) {
      const [x, y] = projetar([r.x, r.y, r.z]), R = r.raio;
      lista.push({ ordem: 7, chave: r.chave, pts: circulo(x, y, R), fundo: "#22252a", largura: 1 }, { ordem: 8, chave: null, pts: circulo(x, y, R * 0.86), fundo: "none", largura: 0.7, traco: "#4a4f57" },
        { ordem: 9, chave: r.chave, pts: circulo(x, y, R * 0.7), fundo: "#c4c9d1", largura: 0.9 }, { ordem: 10, chave: null, pts: circulo(x, y, R * 0.62), fundo: "#2b2f35", largura: 0.5 });
      for (let k = 0; k < 5; k++) for (const lado of [-1, 1]) {
        const a = (k / 5) * 2 * Math.PI - Math.PI / 2, pt = (raio: number, g: number): [number, number] => [x + raio * R * Math.cos(a + g), y + raio * R * Math.sin(a + g)];
        lista.push({ ordem: 11, chave: r.chave, pts: [pt(0.12, lado * 0.9), pt(0.64, lado * 0.27), pt(0.64, lado * 0.1), pt(0.14, lado * 0.1)], fundo: "#dfe3e8", largura: 0.5 });
      }
      lista.push({ ordem: 12, chave: r.chave, pts: circulo(x, y, R * 0.15), fundo: "#aeb4bd", largura: 0.7 });
    } else if (vista === "frente" || vista === "traseira") {
      if (r.chave.startsWith("roda_d") !== (vista === "frente")) continue;
      const [x] = projetar([0, 0, r.z]);
      lista.push({ ordem: -9e5, chave: r.chave, pts: [[x - 10, -c.piso - 16], [x + 10, -c.piso - 16], [x + 10, -3], [x + 7.5, 0], [x - 7.5, 0], [x - 10, -3]], fundo: "#22252a", largura: 1 });
    }
  }
  for (const e of c.espelhos) {
    if (lateral && Math.sign(e.c[2]) !== sinal) continue;
    const [x, y] = projetar(e.c), rx = lateral || vista === "topo" ? e.r[0] : e.r[2], ry = vista === "topo" ? e.r[2] : e.r[1];
    // Retrovisor: elipse achatada em um dos lados
    const k = lateral ? (vista === "esquerda" ? 1 : -1) : 0;
    lista.push({ ordem: 1e5, chave: e.chave, pts: circulo(x, y, rx, ry, 28).map(([a, b]) => [k ? (k * (a - x) > rx * 0.45 ? x + k * rx * 0.45 : a) : a, b] as [number, number]), fundo: "@lata", largura: 1.1 });
  }
  lista.sort((a, b) => a.ordem - b.ordem);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const f of lista) for (const [x, y] of f.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const n = (v: number) => v.toFixed(1);
  const pronta: Desenho = {
    largura: x1 - x0 + 2 * M, altura: y1 - y0 + 2 * M,
    formas: lista.map((f) => ({ chave: f.chave, fundo: f.fundo, largura: f.largura, traco: f.traco ?? TRACO, d: "M" + f.pts.map(([x, y]) => `${n(x - x0 + M)} ${n(y - y0 + M)}`).join("L") + (f.aberto ? "" : "Z") })),
  };
  cache.set(id, pronta);
  return pronta;
}

const cor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#7c3aed");
/** Identificador do preenchimento: uma cor é sólida; várias viram listras diagonais. */
export const idListra = (cores: string[]) => "l" + cores.map((c) => cor(c).slice(1)).join("");
export function preenchimento(cores: string[] | undefined, fundo: string, prefixo = "") {
  if (!cores?.length) return fundo[0] === "@" ? `url(#${prefixo}${fundo.slice(1)})` : fundo;
  return cores.length === 1 ? cor(cores[0]) : `url(#${prefixo}${idListra(cores)})`;
}
export const listras = (cores: Cores) => [...new Map(Object.values(cores).filter((l) => l.length > 1).map((l) => [idListra(l), l.map(cor)])).entries()];

/** SVG completo em texto, usado no PDF e na imagem. */
export function svgTexto(cat: Categoria, vista: Vista, cores: Cores, pixels: number) {
  const d = desenho(cat, vista);
  const defs = Object.entries(DEGRADES).map(([k, [a, b, oa, ob]]) => `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}" stop-opacity="${oa ?? 1}"/>${oa !== undefined ? `<stop offset=".5" stop-color="${b}" stop-opacity="0"/>` : ""}<stop offset="1" stop-color="${b}" stop-opacity="${ob ?? 1}"/></linearGradient>`).join("")
    + listras(cores).map(([id, l]) => `<pattern id="${id}" width="${l.length * 9}" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${l.map((c, i) => `<rect x="${i * 9}" width="9.2" height="9" fill="${c}"/>`).join("")}</pattern>`).join("");
  const formas = d.formas.map((f) => `<path d="${f.d}" fill="${preenchimento(f.chave ? cores[f.chave] : undefined, f.fundo)}" stroke="${f.largura ? f.traco : "none"}" stroke-width="${f.largura}" stroke-linejoin="round" stroke-linecap="round"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${Math.round((pixels * d.altura) / d.largura)}" viewBox="0 0 ${d.largura.toFixed(1)} ${d.altura.toFixed(1)}"><defs>${defs}</defs>${formas}</svg>`;
}
