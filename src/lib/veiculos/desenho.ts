import { carro, type Material, type Ponto } from "./geometria";
import type { Categoria, Vista } from "./tipos";

export type Cores = Record<string, string[]>;
export type Forma = { chave: string | null; d: string; fundo: string; traco: string; largura: number };
export type Desenho = { largura: number; altura: number; formas: Forma[] };

const BASE: Record<Material, string> = { lata: "#ffffff", vidro: "#c3d3df", farol: "#fdf3c8", lanterna: "#f4b8b4", preto: "#3a3e46", placa: "#f1f2f4" };
const TRACO = "#22252b", M = 14;
const cache = new Map<string, Desenho>();

/** Contorno convexo visto de frente (eixos z e y). */
function envoltoria(pts: Ponto[]) {
  const o = [...pts].sort((a, b) => a[2] - b[2] || a[1] - b[1]);
  const meio = (l: Ponto[]) => {
    const r: Ponto[] = [];
    for (const p of l) {
      while (r.length > 1) {
        const [a, b] = r.slice(-2);
        if ((b[2] - a[2]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[2] - a[2]) > 0) break;
        r.pop();
      }
      r.push(p);
    }
    return r.slice(0, -1);
  };
  return [...meio(o), ...meio(o.reverse())];
}

/** Formas de uma vista, já ordenadas de trás para a frente. */
export function desenho(cat: Categoria, vista: Vista): Desenho {
  const id = `${cat}/${vista}`, pronto = cache.get(id);
  if (pronto) return pronto;
  const c = carro(cat), lateral = vista === "esquerda" || vista === "direita";
  const projetar = ([x, y, z]: Ponto): [number, number] =>
    vista === "esquerda" ? [x, -y] : vista === "direita" ? [-x, -y] : vista === "frente" ? [z, -y] : vista === "traseira" ? [-z, -y] : [x, z];
  const lista: { ordem: number; chave: string | null; pts: [number, number][]; fundo: string; largura: number }[] = [];
  const sinal = vista === "esquerda" ? 1 : -1;
  const ordem = ([x, y]: Ponto) => (vista === "frente" ? -x : vista === "traseira" ? x : y);

  if (lateral) {
    const sombra: Ponto[] = [[c.rodas[0].x - 45, c.piso + 2, 0], [c.rodas[0].x - 45, c.piso + 55, 0], [c.rodas[1].x + 45, c.piso + 55, 0], [c.rodas[1].x + 45, c.piso + 2, 0]];
    lista.push({ ordem: -2, chave: null, pts: sombra.map(projetar), fundo: "#2b2e34", largura: 0 });
  } else if (vista !== "topo") {
    const w = c.W / 2 - 4;
    lista.push({ ordem: -1e6, chave: null, pts: [[-w, -c.piso - 40], [w, -c.piso - 40], [w, -c.piso + 6], [-w, -c.piso + 6]], fundo: "#2b2e34", largura: 0 });
  }
  for (const q of c.paineis) {
    if (!q.vistas.includes(vista)) continue;
    const u = q.malha.length - 1, v = q.malha[0].length - 1;
    let contorno: Ponto[];
    if (lateral && Math.sign(q.malha[0][0][2]) !== Math.sign(q.malha[u][0][2]) || (lateral && q.vistas.includes("topo") && q.vistas.includes("traseira") && q.vistas.includes("esquerda") && q.vistas.includes("direita"))) {
      // Visto de lado, um painel que atravessa o carro vira a faixa entre o centro e a borda.
      const bordaLado = q.malha[0][0][2] * sinal > q.malha[u][0][2] * sinal ? q.malha[0] : q.malha[u];
      const centro = q.malha[0][0][2] * q.malha[u][0][2] < 0 ? q.malha[Math.round(u / 2)] : bordaLado === q.malha[0] ? q.malha[u] : q.malha[0];
      if (Math.max(...bordaLado.map((p) => p[2] * sinal)) <= 0) continue;
      contorno = [...centro, ...[...bordaLado].reverse()];
    } else if (q.chave === "teto" && q.capa && vista !== "topo") {
      contorno = envoltoria(q.malha.flat());
    } else {
      contorno = [...q.malha.map((l) => l[0]), ...q.malha[u].slice(1), ...q.malha.map((l) => l[v]).reverse().slice(1), ...[...q.malha[0]].reverse().slice(1, -1)];
    }
    const todos = q.malha.flat();
    const media = todos.reduce((a, p) => a + ordem(p), 0) / todos.length;
    const atravessa = q.malha[0][0][2] * q.malha[u][0][2] < 0 || q.vistas.includes("esquerda") && q.vistas.includes("direita");
    lista.push({
      ordem: (lateral ? (atravessa ? 0 : 1) : media) + (q.decorativo ? 300 : 0), chave: q.decorativo ? null : q.chave,
      pts: contorno.map(projetar), fundo: BASE[q.material], largura: q.decorativo ? 0.8 : 1.5,
    });
  }
  const circulo = (x: number, y: number, r: number, ry = r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + ry * Math.sin((i / n) * 2 * Math.PI)] as [number, number]);
  for (const r of c.rodas) {
    if (lateral && Math.sign(r.z) === sinal) {
      const [x, y] = projetar([r.x, r.y, r.z]);
      lista.push({ ordem: -1, chave: null, pts: circulo(x, y, r.raio + 6), fundo: "#17191d", largura: 0 });
      lista.push({ ordem: 2, chave: r.chave, pts: circulo(x, y, r.raio), fundo: "#2b2e34", largura: 1.2 });
      lista.push({ ordem: 3, chave: r.chave, pts: circulo(x, y, r.raio * 0.66), fundo: "#e4e6ea", largura: 1.2 });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 2 * Math.PI - Math.PI / 2, b = 0.3, q1 = r.raio * 0.2, q2 = r.raio * 0.56;
        lista.push({ ordem: 4, chave: null, pts: [[a - b, q2], [a + b, q2], [a + b, q1], [a - b, q1]].map(([g, d]) => [x + d * Math.cos(g), y + d * Math.sin(g)]), fundo: "#8f959f", largura: 0.7 });
      }
    } else if (vista === "frente" || vista === "traseira") {
      const dianteira = r.chave.startsWith("roda_d");
      if (dianteira !== (vista === "frente")) continue;
      const [x] = projetar([0, 0, r.z]);
      lista.push({ ordem: -9e5, chave: r.chave, pts: [[x - 11, -c.piso - 16], [x + 11, -c.piso - 16], [x + 11, -2], [x + 8, 0], [x - 8, 0], [x - 11, -2]], fundo: "#2b2e34", largura: 1.2 });
    }
  }
  for (const e of c.espelhos) {
    if (lateral && Math.sign(e.c[2]) !== sinal) continue;
    const [x, y] = projetar(e.c), rx = lateral || vista === "topo" ? e.r[0] : e.r[2], ry = vista === "topo" ? e.r[2] : e.r[1];
    lista.push({ ordem: 1e5, chave: e.chave, pts: circulo(x, y, rx, ry, 24), fundo: "#ffffff", largura: 1.3 });
  }
  lista.sort((a, b) => a.ordem - b.ordem);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const f of lista) for (const [x, y] of f.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const n = (v: number) => v.toFixed(1);
  const pronta: Desenho = {
    largura: x1 - x0 + 2 * M, altura: y1 - y0 + 2 * M,
    formas: lista.map((f) => ({ chave: f.chave, fundo: f.fundo, largura: f.largura, traco: TRACO, d: "M" + f.pts.map(([x, y]) => `${n(x - x0 + M)} ${n(y - y0 + M)}`).join("L") + "Z" })),
  };
  cache.set(id, pronta);
  return pronta;
}

const cor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#7c3aed");
/** Identificador do preenchimento: uma cor é sólida; várias viram listras diagonais. */
export const idListra = (cores: string[]) => "l" + cores.map((c) => cor(c).slice(1)).join("");
export const preenchimento = (cores: string[] | undefined, fundo: string) => (!cores?.length ? fundo : cores.length === 1 ? cor(cores[0]) : `url(#${idListra(cores)})`);
export const listras = (cores: Cores) => [...new Map(Object.values(cores).filter((l) => l.length > 1).map((l) => [idListra(l), l.map(cor)])).entries()];

/** SVG completo em texto, usado no PDF e na imagem. */
export function svgTexto(cat: Categoria, vista: Vista, cores: Cores, pixels: number) {
  const d = desenho(cat, vista), defs = listras(cores).map(([id, l]) =>
    `<pattern id="${id}" width="${l.length * 9}" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${l.map((c, i) => `<rect x="${i * 9}" width="9.2" height="9" fill="${c}"/>`).join("")}</pattern>`).join("");
  const formas = d.formas.map((f) => `<path d="${f.d}" fill="${preenchimento(f.chave ? cores[f.chave] : undefined, f.fundo)}" stroke="${f.traco}" stroke-width="${f.largura}" stroke-linejoin="round"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${Math.round((pixels * d.altura) / d.largura)}" viewBox="0 0 ${d.largura.toFixed(1)} ${d.altura.toFixed(1)}"><defs>${defs}</defs>${formas}</svg>`;
}
