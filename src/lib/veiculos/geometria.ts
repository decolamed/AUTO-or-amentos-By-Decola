import type { Categoria, Vista } from "./tipos";

// Uma única geometria por categoria gera as cinco vistas 2D e o modelo 3D.
// Medidas em centímetros: x vai da frente (0) à traseira, y para cima, z positivo é o lado esquerdo do veículo.
export type Ponto = [number, number, number];
export type Material = "lata" | "vidro" | "farol" | "lanterna" | "preto" | "placa";
export type Painel = {
  chave: string; material: Material; decorativo?: boolean; vistas: Vista[];
  malha: Ponto[][]; capa?: boolean; oculto3d?: boolean;
};
export type Roda = { chave: string; x: number; y: number; z: number; raio: number };
export type Espelho = { chave: string; c: Ponto; r: Ponto };
export type Carro = { L: number; H: number; W: number; paineis: Painel[]; rodas: Roda[]; espelhos: Espelho[]; piso: number };

type P = {
  L: number; H: number; W: number; R: number; fx: number; rx: number; s: number;
  capo: number[][]; teto: number[][]; deck: number[][];
  portas: number[]; pd: number; pt: number; cab: number;
  tipo: "carro" | "picape" | "furgao"; correr?: boolean; vidroLateral?: boolean;
};

const PARAMS: Record<Categoria, P> = {
  hatch: { L: 398, H: 149, W: 174, R: 31, fx: 78, rx: 326, s: 25, capo: [[0, 70], [22, 81], [60, 90], [106, 97]],
    teto: [[106, 97], [140, 124], [172, 143], [215, 149], [270, 147], [326, 137], [352, 124], [382, 102]], deck: [[382, 102], [398, 92]],
    portas: [112, 204, 291], pd: 55, pt: 58, cab: 0.77, tipo: "carro" },
  sedan: { L: 468, H: 147, W: 178, R: 32, fx: 84, rx: 362, s: 25, capo: [[0, 69], [24, 80], [70, 90], [122, 96]],
    teto: [[122, 96], [156, 121], [192, 141], [236, 147], [286, 144], [318, 135], [348, 118], [376, 102]], deck: [[376, 102], [440, 103], [468, 96]],
    portas: [128, 221, 313], pd: 54, pt: 60, cab: 0.76, tipo: "carro" },
  suv: { L: 440, H: 168, W: 184, R: 36, fx: 84, rx: 356, s: 32, capo: [[0, 86], [18, 98], [60, 106], [116, 111]],
    teto: [[116, 111], [150, 140], [180, 160], [225, 168], [300, 166], [372, 157], [402, 142], [424, 113]], deck: [[424, 113], [440, 102]],
    portas: [122, 216, 309], pd: 66, pt: 68, cab: 0.8, tipo: "carro", vidroLateral: true },
  picape_simples: { L: 446, H: 158, W: 174, R: 32, fx: 78, rx: 356, s: 31, capo: [[0, 76], [22, 88], [60, 96], [104, 101]],
    teto: [[104, 101], [138, 130], [166, 150], [196, 158], [220, 156], [232, 148], [242, 104]], deck: [[242, 104], [446, 105]],
    portas: [112, 242], pd: 60, pt: 60, cab: 0.79, tipo: "picape" },
  picape: { L: 452, H: 160, W: 176, R: 33, fx: 78, rx: 364, s: 32, capo: [[0, 78], [22, 90], [60, 98], [104, 103]],
    teto: [[104, 103], [138, 132], [168, 152], [208, 160], [268, 158], [292, 150], [306, 106]], deck: [[306, 106], [452, 107]],
    portas: [112, 206, 306], pd: 61, pt: 61, cab: 0.79, tipo: "picape" },
  caminhonete: { L: 532, H: 181, W: 188, R: 39, fx: 96, rx: 412, s: 42, capo: [[0, 96], [16, 108], [60, 115], [130, 119]],
    teto: [[130, 119], [164, 149], [194, 171], [236, 181], [304, 179], [330, 171], [348, 121]], deck: [[348, 121], [532, 122]],
    portas: [138, 240, 348], pd: 76, pt: 72, cab: 0.8, tipo: "picape" },
  van: { L: 560, H: 236, W: 200, R: 35, fx: 98, rx: 436, s: 34, capo: [[0, 86], [18, 106], [48, 122], [78, 132]],
    teto: [[78, 132], [110, 170], [146, 210], [184, 230], [260, 236], [500, 236], [552, 232], [557, 126]], deck: [[557, 126], [560, 118]],
    portas: [104, 204, 335], pd: 66, pt: 60, cab: 0.86, tipo: "furgao", correr: true },
  utilitario: { L: 440, H: 184, W: 180, R: 32, fx: 80, rx: 350, s: 30, capo: [[0, 76], [20, 92], [56, 102], [96, 108]],
    teto: [[96, 108], [130, 138], [164, 164], [200, 180], [250, 184], [380, 184], [430, 180], [436, 108]], deck: [[436, 108], [440, 100]],
    portas: [108, 210], pd: 60, pt: 58, cab: 0.86, tipo: "furgao" },
};

/** Curva suave (Hermite monotônica) que passa pelos pontos. */
function curva(pts: number[][]) {
  const n = pts.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = Math.min(1, Math.max(0, (x - pts[i][0]) / h));
    const a = 1 - t;
    return a * a * (1 + 2 * t) * pts[i][1] + h * t * a * a * m[i] + t * t * (3 - 2 * t) * pts[i + 1][1] - h * t * t * a * m[i + 1];
  };
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const cache = new Map<Categoria, Carro>();
export function carro(cat: Categoria): Carro {
  const pronto = cache.get(cat);
  if (pronto) return pronto;
  const p = PARAMS[cat], { L, H, W, R, fx, rx, s, pd, pt } = p;
  const cw = p.capo[p.capo.length - 1][0], fim = p.teto[p.teto.length - 1][0];
  const capo = curva(p.capo), teto = curva(p.teto), deck = curva(p.deck);
  const hc = p.teto[0][1], hd = p.deck[0][1];
  const cinta = (x: number) => mix(hc, hd, Math.min(1, Math.max(0, (x - cw) / (fim - cw))));
  const ombro = (x: number) => (x < cw ? capo(x) : x > fim ? deck(x) : cinta(x));
  const Ra = R + 5.5;
  const arco = (x: number, base: number) => {
    let y = base;
    for (const c of [fx, rx]) { const k = Ra * Ra - (x - c) ** 2; if (k > 0) y = Math.max(y, R + Math.sqrt(k)); }
    return y;
  };
  const baixo = (x: number) => arco(x, s);
  const meia = (x: number, y: number) => {
    const f = Math.max(0, 1 - x / 95), t = Math.max(0, 1 - (L - x) / 85), o = ombro(x);
    const planta = 1 - 0.17 * f ** 2.4 - (p.tipo === "carro" ? 0.13 : 0.04) * t ** 2.4;
    const corpo = y <= o ? 1 - 0.07 * ((o - y) / o) ** 2 - 0.035 * Math.max(0, (y - (o - 14)) / 14) ** 2
      : mix(0.965, p.cab, Math.min(1, (y - o) / Math.max(1, H - o)));
    return (W / 2) * planta * corpo;
  };

  const paineis: Painel[] = [];
  type F = (x: number) => number;
  const LADOS: [string, number, Vista][] = [["e", 1, "esquerda"], ["d", -1, "direita"]];
  const faixa = (chave: string, x0: number, x1: number, lo: F, up: F, o: { material?: Material; vistas?: Vista[]; decorativo?: boolean; fora?: number; nu?: number; nv?: number; lados?: string } = {}) => {
    if (x1 - x0 < 1) return;
    for (const [suf, sinal, vista] of LADOS) {
      if (o.lados && !o.lados.includes(suf)) continue;
      const nu = o.nu ?? 26, nv = o.nv ?? 9, malha: Ponto[][] = [];
      for (let i = 0; i <= nu; i++) {
        const x = mix(x0, x1, i / nu), a = lo(x), b = Math.max(a + 0.01, up(x)), linha: Ponto[] = [];
        for (let j = 0; j <= nv; j++) { const y = mix(a, b, j / nv); linha.push([x, y, sinal * (meia(x, y) + (o.fora ?? 0))]); }
        malha.push(linha);
      }
      paineis.push({ chave: `${chave}_${suf}`, material: o.material ?? "lata", decorativo: o.decorativo, vistas: [vista, ...(o.vistas ?? [])], malha });
    }
  };
  // Superfície que atravessa o carro de um lado ao outro, com leve abaulamento.
  const capa = (chave: string, caminho: number[][], abaular: (v: number, t: number) => [number, number], vistas: Vista[], o: { material?: Material; t0?: number; t1?: number; decorativo?: boolean; nu?: number } = {}) => {
    const nu = o.nu ?? 18, malha: Ponto[][] = [], t0 = o.t0 ?? -1, t1 = o.t1 ?? 1;
    for (let i = 0; i <= nu; i++) {
      const t = mix(t0, t1, i / nu);
      malha.push(caminho.map(([x, y], j) => {
        const [dx, dy] = abaular(caminho.length > 1 ? j / (caminho.length - 1) : 0, t);
        return [x + dx, y + dy, t * meia(x, y)] as Ponto;
      }));
    }
    paineis.push({ chave, material: o.material ?? "lata", decorativo: o.decorativo, vistas, malha, capa: t0 === -1 && t1 === 1 });
  };
  const trilha = (f: F, a: number, b: number, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = mix(a, b, i / n); return [x, f(x)]; });
  const vertical = (x: number, a: number, b: number, n = 6) => Array.from({ length: n + 1 }, (_, i) => [x, mix(a, b, i / n)]);
  const arc = (t: number) => 1 - t * t;
  const LAT: Vista[] = ["esquerda", "direita"];
  const bicoF = p.tipo === "furgao" ? 9 : 13, bicoT = p.tipo === "carro" ? 9 : 4;

  // Dianteira
  const h0 = capo(0), farolFim = Math.min(fx - Ra - 2, 40), paraFim = fx - Ra + 3;
  const base = (x: number) => s + 7 * Math.max(0, 1 - x / 16) ** 2;
  capa("parachoque_d", vertical(0, base(0), pd), (v, t) => [-bicoF * arc(t) * (0.8 + 0.2 * v), 0], ["frente", "topo", ...LAT]);
  capa("grade", vertical(0, pd, h0), (_, t) => [-bicoF * arc(t), 0], ["frente", "topo"], { material: "preto", t0: -0.52, t1: 0.52 });
  for (const [suf, z] of [["e", 1], ["d", -1]] as const)
    capa(`farol_${suf}`, vertical(0, pd, h0), (_, t) => [-bicoF * arc(t), 0], ["frente", "topo"], { material: "farol", t0: z * 0.52, t1: z });
  capa("placa_d", vertical(0, pd - 13, pd - 3, 1), (_, t) => [-bicoF * arc(t) - 1, 0], ["frente"], { material: "placa", t0: -0.24, t1: 0.24, decorativo: true });
  capa("entrada", vertical(0, base(0) + 5, base(0) + 14, 1), (_, t) => [-bicoF * arc(t) - 0.6, 0], ["frente"], { material: "preto", t0: -0.5, t1: 0.5, decorativo: true });
  faixa("parachoque_d", 0, paraFim, base, () => pd, { vistas: ["frente"], nu: 12 });
  faixa("farol", 0, farolFim, () => pd, (x) => mix(capo(x), pd + 2, Math.max(0, x / farolFim) ** 3), { material: "farol", vistas: ["frente"], nu: 12 });
  const d1 = p.portas[0], d2 = p.portas[1], d3 = p.portas[2];
  faixa("paralama_d", 0.5, d1, (x) => (x < farolFim ? mix(capo(x), pd + 2, (x / farolFim) ** 3) : x < paraFim ? pd : baixo(x)), ombro, { vistas: ["frente", "topo"], nu: 44 });
  capa("capo", trilha(capo, 0, cw), (v, t) => [-bicoF * arc(t) * (1 - v) ** 2 + 5 * v ** 3 * -arc(t), 4 * arc(t) * Math.min(1, v * 2)], ["frente", "topo", ...LAT]);

  // Cabine
  const picos = p.teto.reduce((a, b) => (b[1] > a[1] ? b : a))[1];
  const inicioTeto = p.teto.find((q) => q[1] > picos * 0.955)![0];
  const fimTeto = p.tipo === "carro" ? p.teto[p.teto.length - 3][0] : p.teto[p.teto.length - 2][0];
  capa("parabrisa", trilha(teto, cw, inicioTeto), (v, t) => [-5 * arc(t) * (1 - v * 0.7), 3 * arc(t) * v], ["frente", "topo", ...LAT], { material: "vidro" });
  capa("teto", trilha(teto, inicioTeto, fimTeto), (_, t) => [0, 3.5 * arc(t)], ["frente", "traseira", "topo", ...LAT]);
  const caminhoVigia = p.tipo === "carro" ? trilha(teto, fimTeto, fim)
    : [[fimTeto, teto(fimTeto)], ...Array.from({ length: 6 }, (_, i) => [mix(fimTeto, fim, (i + 1) / 6), mix(teto(fimTeto), hd, (i + 1) / 6)])];
  capa("vigia", caminhoVigia, (v, t) => [4 * arc(t) * v, 3 * arc(t) * (1 - v)], ["traseira", "topo", ...LAT], { material: "vidro" });

  const borda = p.tipo === "furgao" ? 9 : 6.5, vidroAlto = (x: number) => teto(x) - borda, vidroBaixo = (x: number) => cinta(x) + 1.5;
  let gx = cw; while (vidroAlto(gx) < vidroBaixo(gx) + 2) gx += 1;
  let gf = fim; while (vidroAlto(gf) < vidroBaixo(gf) + 2) gf -= 1;
  const simples = p.portas.length === 2 && p.tipo === "picape", furgao = p.tipo === "furgao";
  const limVidro = furgao ? d2 - 7 : simples ? Math.min(gf, d2 - 6) : d2 - 3.5;
  const T: Vista[] = ["topo"];
  faixa("coluna_a", cw, inicioTeto, (x) => (x < gx ? cinta(x) : vidroAlto(x)), teto, { vistas: ["frente", ...T] });
  faixa("vidro_d", gx, limVidro, vidroBaixo, vidroAlto, { material: "vidro", vistas: T });
  faixa("porta_d", d1, d2, (x) => arco(x, s + 8), cinta, { vistas: T });
  if (furgao) {
    const alto = (x: number) => teto(x) - 2.5, f3 = d3 ?? d2;
    faixa("coluna_b", limVidro, d2, vidroBaixo, vidroAlto);
    if (d3) faixa("porta_correr", d2, d3, (x) => arco(x, s + 8), alto, { lados: "d", vistas: T });
    if (d3) faixa("lateral", d2, d3, (x) => arco(x, s + 8), alto, { lados: "e", vistas: T });
    const alturaLanterna = Math.min(H * 0.62, 132);
    const fecho = (x: number) => (x < fimTeto ? alto(x) : mix(alto(fimTeto), H * 0.9, (x - fimTeto) / (L - fimTeto)));
    faixa(d3 ? "paralama_t" : "lateral", f3, L, (x) => (x > L - 13 ? alturaLanterna : x > rx + Ra - 3 ? pt : arco(x, x < rx ? s + 8 : pt)), fecho, { nu: 70, nv: 14, vistas: ["traseira", ...T] });
    faixa("lanterna", L - 13, L, () => pt, () => alturaLanterna, { material: "lanterna", vistas: ["traseira"], nu: 4 });
  } else if (!simples) {
    const fimPortaVidro = p.vidroLateral ? d3 - 2 : Math.min(d3 + (p.tipo === "carro" ? 6 : -4), gf);
    faixa("coluna_b", d2 - 3.5, d2 + 3.5, vidroBaixo, vidroAlto, { nu: 3, vistas: T });
    faixa("vidro_t", d2 + 3.5, fimPortaVidro, vidroBaixo, vidroAlto, { material: "vidro", vistas: T });
    faixa("porta_t", d2, d3, (x) => arco(x, s + 8), cinta, { vistas: T, nu: 40 });
    let inicioC = fimPortaVidro;
    if (p.vidroLateral) {
      faixa("coluna_c", d3 - 2, d3 + 5, vidroBaixo, vidroAlto, { nu: 3 });
      const lim = Math.min(gf - 14, fimTeto + 8);
      faixa("vidro_l", d3 + 5, lim, vidroBaixo, (x) => vidroAlto(x) - 1, { material: "vidro", vistas: T });
      inicioC = lim;
    }
    faixa("coluna_c", inicioC, fim - 0.5, (x) => cinta(x) + 0.5, (x) => (x < fimTeto ? vidroAlto(x) : teto(x)), { vistas: ["traseira", ...T] });
  } else faixa("coluna_c", limVidro, fim - 0.5, (x) => cinta(x) + 0.5, (x) => (x < fimTeto ? vidroAlto(x) : teto(x)), { vistas: T });
  faixa("teto_l", inicioTeto, fimTeto, furgao ? (x) => (x < d2 ? vidroAlto(x) : teto(x) - 2.5) : vidroAlto, teto, { vistas: T });
  

  // Traseira
  const lx = L - (p.tipo === "carro" ? 36 : 15), hL = ombro(L), br = rx + Ra - 3;
  if (p.tipo === "picape") {
    faixa("cacamba_l", fim, lx, (x) => (x > br ? pt : arco(x, x < rx ? s + 8 : pt)), ombro, { nu: 50, vistas: ["traseira", "topo"] });
    faixa("lanterna", lx, L, () => pt + 2, ombro, { material: "lanterna", vistas: ["traseira", "topo"], nu: 5 });
  } else if (p.tipo === "carro") {
    faixa("paralama_t", d3, L, (x) => (x > lx ? mix(pt + 4, ombro(x) - 3, 0) + (ombro(x) - 4 - pt - 4) * Math.min(1, (x - lx) / 14) : x > br ? pt : arco(x, x < rx ? s + 8 : pt)), ombro, { nu: 60, vistas: ["traseira", "topo"] });
    faixa("lanterna", lx, L, () => pt, (x) => pt + 4 + (ombro(x) - 8 - pt) * Math.min(1, (x - lx) / 14), { material: "lanterna", vistas: ["traseira"], nu: 12 });
  }
  faixa("parachoque_t", br, L, (x) => s + 6 * Math.max(0, 1 - (L - x) / 16) ** 2, () => pt, { vistas: ["traseira"], nu: 12 });
  faixa("saia", fx + Ra - 2, rx - Ra + 2, () => s, () => s + 8, { nu: 6, nv: 3 });
  capa("parachoque_t", vertical(L, s + 6, pt), (_, t) => [bicoT * arc(t), 0], ["traseira", "topo", ...LAT]);
  const larg = p.tipo === "carro" ? 0.66 : 0.84, tampa = p.tipo === "carro" ? "porta_malas" : "tampa_t";
  const face = p.tipo === "picape" ? vertical(L, hL, pt, 8) : [...trilha(deck, fim, L, 6), ...vertical(L, hL, pt, 6).slice(1)];
  const emb = (v: number, t: number): [number, number] => [bicoT * arc(t) * Math.min(1, v * 1.6 + (p.tipo === "picape" ? 1 : 0)), 0];
  capa(tampa, face, emb, ["traseira", "topo", ...LAT], { t0: -larg, t1: larg });
  if (p.tipo === "carro") {
    const n = 7;
    for (const z of [1, -1]) capa(tampa, face.slice(0, n), emb2(face.length, bicoT), ["traseira", "topo", ...LAT], { t0: z * larg, t1: z, nu: 5 });
  }
  for (const [suf, z] of [["e", 1], ["d", -1]] as const)
    capa(`lanterna_${suf}`, vertical(L, p.tipo === "furgao" ? Math.min(H * 0.62, 132) : hL, pt), (_, t) => [bicoT * arc(t), 0], ["traseira"], { material: "lanterna", t0: z * larg, t1: z, nu: 5 });
  capa("placa_t", vertical(L, pt + 6, pt + 17, 1), (_, t) => [bicoT * arc(t) + 1, 0], ["traseira"], { material: "placa", t0: -0.24, t1: 0.24, decorativo: true });
  if (p.tipo === "picape") {
    const fundo = s + 26;
    capa("cacamba", [[fim + 5, fundo], [L - 5, fundo]], () => [0, 0], ["topo"], { material: "preto", t0: -0.86, t1: 0.86, nu: 8 });
    for (const z of [0.86, -0.86]) paineis.push({ chave: "cacamba", material: "preto", vistas: [], malha: [fim + 5, L - 5].map((x) => [[x, fundo, z * meia(x, fundo)], [x, ombro(x), z * meia(x, ombro(x))]] as Ponto[]) });
    for (const z of [1, -1]) paineis.push({ chave: `cacamba_l_${z > 0 ? "e" : "d"}`, material: "lata", vistas: ["topo"], malha: [fim + 1, L].map((x) => [[x, ombro(x), z * 0.86 * meia(x, ombro(x))], [x, ombro(x), z * meia(x, ombro(x))]] as Ponto[]) });
  }
  // Maçanetas
  const maca = (x: number, lados?: string) => faixa("macaneta", x - 24, x - 8, (q) => cinta(q) - 14, (q) => cinta(q) - 10.5, { material: "preto", decorativo: true, fora: 0.7, nu: 2, nv: 1, lados });
  maca(d2); if (!simples && !furgao) maca(d3 - 2); if (p.correr) maca(d2 + 34, "d");

  // Peças únicas que também aparecem de lado
  for (const q of paineis) for (const unica of ["teto", "parachoque_d", "parachoque_t"]) if (q.chave.startsWith(unica === "teto" ? "teto_l_" : `${unica}_`)) q.chave = unica;

  const zr = W / 2 - 12;
  const rodas = LADOS.flatMap(([suf, z]) => [
    { chave: `roda_d_${suf}`, x: fx, y: R, z: z * zr, raio: R }, { chave: `roda_t_${suf}`, x: rx, y: R, z: z * zr, raio: R }]);
  const ex = Math.max(gx + 8, d1 + 12);
  const espelhos = LADOS.map(([suf, z]) => ({ chave: `retrovisor_${suf}`, c: [ex, cinta(ex) + 8, z * (meia(ex, cinta(ex)) + 9)] as Ponto, r: (furgao ? [6, 13, 9] : [7, 7.5, 11]) as Ponto }));
  const feito = { L, H, W, paineis, rodas, espelhos, piso: s };
  cache.set(cat, feito);
  return feito;
}
function emb2(total: number, bico: number) {
  return (v: number, t: number): [number, number] => [bico * (1 - t * t) * Math.min(1, ((v * 6) / (total - 1)) * 1.6), 0];
}

/** Peças que existem em cada categoria, sem repetição. */
export function pecasDaCategoria(cat: Categoria) {
  const c = carro(cat);
  return [...new Set([...c.paineis.filter((q) => !q.decorativo), ...c.espelhos, ...c.rodas].map((q) => q.chave))];
}
