import type { Categoria, Vista } from "./tipos";

// Uma única geometria por estilo gera as cinco vistas 2D e o modelo 3D.
// Medidas em centímetros: x vai da frente (0) à traseira, y para cima, z positivo é o lado esquerdo do veículo.
export type Ponto = [number, number, number];
export type Material = "lata" | "vidro" | "farol" | "lanterna" | "preto" | "placa" | "cromo";
export type Painel = { chave: string; material: Material; decorativo?: boolean; vistas: Vista[]; malha: Ponto[][]; capa?: boolean };
export type Roda = { chave: string; x: number; y: number; z: number; raio: number };
export type Espelho = { chave: string; c: Ponto; r: Ponto };
export type Linha = { pts: Ponto[]; vistas: Vista[] };
export type Carro = { L: number; H: number; W: number; paineis: Painel[]; rodas: Roda[]; espelhos: Espelho[]; linhas: Linha[]; piso: number; contorno: [number, number][] };

type P = {
  L: number; H: number; W: number; R: number; fx: number; rx: number; s: number; // comprimento, altura, largura, roda, eixos, piso
  hn: number; cw: number; hc: number; // altura do bico, fim e altura do capô
  tx: number; rf: number; rh: number; // topo do para-brisa, fim do teto e sua altura
  ex: number; hd: number; dt: number; // base do vidro traseiro, altura ali e na ponta da traseira
  portas: number[]; pd: number; pt: number; cab: number;
  tipo: "carro" | "picape" | "furgao"; correr?: boolean; vl?: boolean; duas?: boolean; robusto?: boolean; bico?: number;
};
const carroBase = { cab: 0.77, tipo: "carro" } as const, picapeBase = { cab: 0.8, tipo: "picape", robusto: true } as const, furgaoBase = { cab: 0.87, tipo: "furgao" } as const;
const POPULAR = { ...carroBase, L: 388, H: 143, W: 164, R: 28.5, fx: 76, rx: 320, s: 23, hn: 73, cw: 108, hc: 94, tx: 174, rf: 324, rh: 135, ex: 372, hd: 97, dt: 90, pd: 50, pt: 53 };
const GRANDE = { ...picapeBase, L: 532, H: 180, W: 186, R: 39, fx: 96, rx: 406, s: 41, hn: 106, cw: 130, hc: 119, tx: 196, dt: 122, hd: 121, pd: 76, pt: 72 };

const PARAMS: Record<Categoria, P> = {
  hatch_mini: { ...carroBase, L: 362, H: 150, W: 164, R: 28.5, fx: 67, rx: 299, s: 23, hn: 82, cw: 90, hc: 99, tx: 154, rf: 312, rh: 140, ex: 348, hd: 101, dt: 93, portas: [97, 184, 264], pd: 56, pt: 58 },
  hatch_classico: { ...POPULAR, portas: [112, 201, 281] },
  hatch_duas: { ...POPULAR, portas: [112, 232], duas: true },
  hatch_quadrado: { ...carroBase, L: 370, H: 146, W: 158, R: 27.5, fx: 70, rx: 307, s: 23, hn: 81, cw: 102, hc: 95, tx: 151, rf: 337, rh: 139, ex: 362, hd: 97, dt: 92, portas: [104, 190, 269], pd: 52, pt: 53, cab: 0.81 },
  hatch: { ...carroBase, L: 407, H: 148, W: 177, R: 32.5, fx: 82, rx: 337, s: 22, hn: 79, cw: 106, hc: 99, tx: 180, rf: 344, rh: 138, ex: 390, hd: 105, dt: 97, portas: [117, 209, 295], pd: 55, pt: 58 },
  hatch_alto: { ...carroBase, L: 400, H: 158, W: 172, R: 30.5, fx: 76, rx: 330, s: 24, hn: 84, cw: 97, hc: 103, tx: 174, rf: 346, rh: 147, ex: 387, hd: 105, dt: 97, portas: [108, 203, 290], pd: 57, pt: 59 },
  sedan_compacto: { ...carroBase, L: 436, H: 148, W: 173, R: 30.5, fx: 81, rx: 335, s: 23, hn: 77, cw: 107, hc: 97, tx: 180, rf: 300, rh: 141, ex: 366, hd: 107, dt: 104, portas: [115, 206, 293], pd: 54, pt: 59 },
  sedan: { ...carroBase, L: 466, H: 144, W: 182, R: 33.5, fx: 89, rx: 359, s: 21, hn: 73, cw: 118, hc: 96, tx: 198, rf: 304, rh: 138, ex: 398, hd: 106, dt: 105, portas: [126, 221, 310], pd: 53, pt: 59 },
  sedan_classico: { ...carroBase, L: 456, H: 142, W: 171, R: 29, fx: 87, rx: 344, s: 24, hn: 78, cw: 128, hc: 93, tx: 180, rf: 316, rh: 137, ex: 362, hd: 97, dt: 95, portas: [130, 218, 301], pd: 52, pt: 54, cab: 0.79 },
  suv_compacto: { ...carroBase, L: 427, H: 162, W: 178, R: 34.5, fx: 83, rx: 343, s: 27, hn: 92, cw: 106, hc: 110, tx: 178, rf: 374, rh: 151, ex: 413, hd: 115, dt: 106, portas: [118, 212, 301], pd: 65, pt: 67, vl: true, robusto: true },
  suv_quadrado: { ...carroBase, L: 428, H: 170, W: 180, R: 35.5, fx: 83, rx: 343, s: 29, hn: 100, cw: 112, hc: 113, tx: 164, rf: 388, rh: 161, ex: 418, hd: 115, dt: 109, portas: [119, 212, 301], pd: 69, pt: 69, cab: 0.82, vl: true, robusto: true },
  suv: { ...carroBase, L: 452, H: 166, W: 186, R: 36.5, fx: 91, rx: 362, s: 27, hn: 91, cw: 116, hc: 111, tx: 192, rf: 394, rh: 153, ex: 437, hd: 117, dt: 107, portas: [127, 224, 317], pd: 65, pt: 68, vl: true, robusto: true },
  suv_cupe: { ...carroBase, L: 434, H: 153, W: 179, R: 34.5, fx: 85, rx: 347, s: 26, hn: 87, cw: 107, hc: 106, tx: 185, rf: 292, rh: 147, ex: 410, hd: 114, dt: 111, portas: [119, 213, 303], pd: 62, pt: 67, robusto: true },
  suv_grande: { ...carroBase, L: 482, H: 184, W: 187, R: 39.5, fx: 93, rx: 369, s: 33, hn: 106, cw: 125, hc: 121, tx: 190, rf: 420, rh: 172, ex: 465, hd: 123, dt: 114, portas: [132, 229, 324], pd: 75, pt: 74, cab: 0.81, vl: true, robusto: true },
  minivan: { ...carroBase, L: 438, H: 168, W: 176, R: 31.5, fx: 80, rx: 344, s: 24, hn: 87, cw: 91, hc: 106, tx: 174, rf: 378, rh: 157, ex: 422, hd: 109, dt: 100, portas: [108, 208, 305], pd: 59, pt: 61, cab: 0.81, vl: true },
  picape_simples: { ...picapeBase, L: 446, H: 157, W: 172, R: 31.5, fx: 78, rx: 356, s: 29, hn: 82, cw: 105, hc: 101, tx: 174, rf: 228, rh: 150, ex: 243, hd: 104, dt: 105, portas: [112, 243], pd: 58, pt: 60 },
  picape: { ...picapeBase, L: 453, H: 159, W: 174, R: 32.5, fx: 78, rx: 364, s: 30, hn: 84, cw: 105, hc: 103, tx: 176, rf: 290, rh: 151, ex: 307, hd: 106, dt: 107, portas: [112, 207, 307], pd: 60, pt: 61 },
  picape_media: { ...picapeBase, L: 494, H: 168, W: 184, R: 36.5, fx: 93, rx: 387, s: 32, hn: 96, cw: 121, hc: 113, tx: 196, rf: 320, rh: 158, ex: 344, hd: 115, dt: 116, portas: [130, 229, 344], pd: 68, pt: 68 },
  caminhonete_simples: { ...GRANDE, rf: 250, rh: 171, ex: 266, portas: [138, 266] },
  caminhonete: { ...GRANDE, rf: 332, rh: 171, ex: 350, portas: [138, 241, 350] },
  caminhonete_grande: { ...picapeBase, L: 591, H: 196, W: 204, R: 42, fx: 105, rx: 462, s: 45, hn: 124, cw: 150, hc: 133, tx: 222, rf: 382, rh: 187, ex: 402, hd: 134, dt: 135, portas: [162, 276, 402], pd: 88, pt: 80 },
  utilitario: { ...furgaoBase, L: 440, H: 184, W: 180, R: 32, fx: 80, rx: 350, s: 28, hn: 88, cw: 94, hc: 109, tx: 166, rf: 428, rh: 179, ex: 436, hd: 110, dt: 104, portas: [108, 211], pd: 60, pt: 58 },
  multivan: { ...carroBase, L: 438, H: 182, W: 180, R: 32, fx: 80, rx: 348, s: 28, hn: 88, cw: 94, hc: 109, tx: 166, rf: 414, rh: 174, ex: 431, hd: 111, dt: 105, portas: [108, 207, 304], pd: 60, pt: 58, cab: 0.86, vl: true },
  van_media: { ...furgaoBase, L: 530, H: 194, W: 192, R: 34.5, fx: 92, rx: 420, s: 28, hn: 98, cw: 82, hc: 119, tx: 172, rf: 516, rh: 188, ex: 526, hd: 118, dt: 112, portas: [106, 208, 334], pd: 64, pt: 58, correr: true },
  van: { ...furgaoBase, L: 560, H: 240, W: 200, R: 35.5, fx: 98, rx: 436, s: 32, hn: 104, cw: 80, hc: 130, tx: 172, rf: 548, rh: 235, ex: 557, hd: 128, dt: 120, portas: [108, 210, 338], pd: 68, pt: 58, correr: true },
  van_classica: { ...furgaoBase, L: 450, H: 204, W: 172, R: 30.5, fx: 92, rx: 330, s: 33, hn: 106, cw: 11, hc: 113, tx: 42, rf: 436, rh: 198, ex: 446, hd: 112, dt: 106, portas: [28, 122, 226], pd: 60, pt: 56, correr: true, bico: 8 },
};

/** Curva suave (Hermite monotônica) que passa pelos pontos. */
function curva(pts: number[][]) {
  const n = pts.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = Math.min(1, Math.max(0, (x - pts[i][0]) / h)), a = 1 - t;
    return a * a * (1 + 2 * t) * pts[i][1] + h * t * a * a * m[i] + t * t * (3 - 2 * t) * pts[i + 1][1] - h * t * t * a * m[i + 1];
  };
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lim = (t: number) => Math.min(1, Math.max(0, t));

const cache = new Map<Categoria, Carro>();
export function carro(cat: Categoria): Carro {
  const pronto = cache.get(cat);
  if (pronto) return pronto;
  const p = PARAMS[cat], { L, H, W, R, fx, rx, s, pd, pt, cw, hc, hn, tx, rf, rh, ex, hd, dt } = p;
  const ehCarro = p.tipo === "carro", furgao = p.tipo === "furgao", picape = p.tipo === "picape", simples = picape && p.portas.length === 2;
  const capo = curva([[0, hn], [cw * 0.16, hn + (hc - hn) * 0.42], [cw * 0.5, hn + (hc - hn) * 0.78], [cw, hc]]);
  const h1 = H * 0.968, vidroF = tx - cw, vidroT = ex - rf;
  const teto = curva([[cw, hc], [cw + vidroF * 0.33, mix(hc, h1, 0.4)], [cw + vidroF * 0.68, mix(hc, h1, 0.76)], [tx, h1], [mix(tx, rf, 0.4), H], [rf, rh],
    [rf + vidroT * 0.4, mix(rh, hd, ehCarro ? 0.27 : 0.12)], [rf + vidroT * 0.75, mix(rh, hd, ehCarro ? 0.62 : 0.5)], [ex, hd]]);
  const deck = curva([[ex, hd], [mix(ex, L, 0.6), mix(hd, dt, ehCarro ? 0.25 : 0.6)], [L, dt]]);
  const cinta = (x: number) => mix(hc, hd, lim((x - cw) / (ex - cw)));
  const ombro = (x: number) => (x < cw ? capo(x) : x > ex ? deck(x) : cinta(x));
  const Ra = R + (p.robusto ? 6.5 : 5);
  const arco = (x: number, base: number) => {
    let y = base;
    for (const c of [fx, rx]) { const k = Ra * Ra - (x - c) ** 2; if (k > 0) y = Math.max(y, R + Math.sqrt(k)); }
    return y;
  };
  const meia = (x: number, y: number) => {
    const f = Math.max(0, 1 - x / 80), t = Math.max(0, 1 - (L - x) / 78), o = ombro(x);
    const planta = 1 - 0.2 * f ** 2.6 - (ehCarro ? 0.15 : picape ? 0.05 : 0.04) * t ** 2.6;
    const corpo = y <= o ? 1 - 0.075 * ((o - y) / o) ** 2 - 0.045 * Math.max(0, (y - (o - 16)) / 16) ** 2
      : mix(0.955, p.cab, lim((y - o) / Math.max(1, H - o)) ** 1.15);
    return (W / 2) * planta * corpo;
  };
  const arc = (t: number) => 1 - t * t;
  // Perfil arredondado do bico e da traseira, como um carro visto de lado
  const Bf = p.bico ?? (furgao ? 12 : picape ? 12 : 15), Bt = ehCarro ? 10 : 4;
  const bico = (y: number) => { const t = lim((y - s) / (hn - s)); return Bf * (1 - 0.62 * Math.max(0, (t - 0.42) / 0.58) ** 2 - 0.5 * Math.max(0, (0.28 - t) / 0.28) ** 2); };
  const cauda = (y: number) => { const t = lim((y - s) / (dt - s)); return Bt * (1 - 0.65 * Math.max(0, (t - 0.45) / 0.55) ** 2 - 0.45 * Math.max(0, (0.3 - t) / 0.3) ** 2); };

  const paineis: Painel[] = [], linhas: Linha[] = [];
  type F = (x: number) => number;
  const LADOS: [string, number, Vista][] = [["e", 1, "esquerda"], ["d", -1, "direita"]];
  const T: Vista[] = ["topo"], LAT: Vista[] = ["esquerda", "direita"];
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
  type Caminho = (t: number) => number[][];
  const capa = (chave: string, caminho: number[][] | Caminho, abaular: (v: number, t: number, y: number) => [number, number], vistas: Vista[], o: { material?: Material; t0?: number; t1?: number; decorativo?: boolean; nu?: number } = {}) => {
    const nu = o.nu ?? 18, malha: Ponto[][] = [], t0 = o.t0 ?? -1, t1 = o.t1 ?? 1;
    for (let i = 0; i <= nu; i++) {
      const t = mix(t0, t1, i / nu), pts = typeof caminho === "function" ? caminho(t) : caminho;
      malha.push(pts.map(([x, y], j) => { const [dx, dy] = abaular(j / (pts.length - 1), t, y); return [x + dx, y + dy, t * meia(x, y)] as Ponto; }));
    }
    paineis.push({ chave, material: o.material ?? "lata", decorativo: o.decorativo, vistas, malha, capa: t0 === -1 && t1 === 1 });
  };
  const trilha = (f: F, a: number, b: number, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = mix(a, b, i / n); return [x, f(x)]; });
  const vertical = (x: number, a: number, b: number, n = 6) => Array.from({ length: n + 1 }, (_, i) => [x, mix(a, b, i / n)]);
  const naFrente = (_v: number, t: number, y: number): [number, number] => [-bico(y) * arc(t), 0];
  const adiante = (extra: number) => (_v: number, t: number, y: number): [number, number] => [-bico(y) * arc(t) - extra, 0];
  const linhaLado = (f: F, a: number, b: number, fora = 0.5, n = 24) => LADOS.forEach(([, z, vista]) =>
    linhas.push({ vistas: [vista], pts: Array.from({ length: n + 1 }, (_, i) => { const x = mix(a, b, i / n), y = f(x); return [x, y, z * (meia(x, y) + fora)] as Ponto; }) }));

  // Dianteira: grade no centro, faróis que sobem para o para-lama e para-choque que acompanha os dois
  const d1 = p.portas[0], d2 = p.portas[1], d3 = p.portas[2], altoF = hn - pd, G = picape || p.robusto ? 0.56 : 0.5;
  const ff = Math.min(fx - Ra - 1, p.bico ? 16 : 44, d1 - 6), paraFim = Math.min(fx - Ra + 4, d1 - 1), farolBaixo = pd + altoF * (picape ? 0.12 : 0.34);
  const base = (x: number) => s + 3 + 8 * Math.max(0, 1 - x / 20) ** 2;
  const divisa: F = (x) => (x < ff ? mix(farolBaixo, mix(pd, capo(ff), picape ? 0.4 : 0.6), (x / ff) ** 1.5) : mix(mix(pd, capo(ff), picape ? 0.4 : 0.6), R + Ra * 0.78, lim((x - ff) / Math.max(1, paraFim - ff))));
  const topoPara = (t: number) => mix(pd, farolBaixo, lim((Math.abs(t) - G + 0.03) / 0.06));
  capa("parachoque_d", (t) => vertical(0, base(0), topoPara(t), 10), naFrente, ["frente", "topo", ...LAT], { nu: 40 });
  capa("grade", vertical(0, pd, hn - 1.5), adiante(0.2), ["frente", "topo", ...LAT], { material: "preto", t0: -G, t1: G });
  for (const [suf, z] of [["e", 1], ["d", -1]] as const) capa(`farol_${suf}`, vertical(0, farolBaixo, hn - 1.5), adiante(0.2), ["frente", "topo"], { material: "farol", t0: z * G, t1: z });
  faixa("parachoque_d", 0, paraFim, base, divisa, { vistas: ["frente"], nu: 24 });
  const baixo: F = (x) => arco(x, s + 1);
  faixa("paralama_d", 0.5, d1, (x) => (x < paraFim ? divisa(x) : baixo(x)), ombro, { vistas: ["frente", "topo"], nu: 60 });
  faixa("farol", 0, ff, divisa, (x) => mix(capo(x) - 1.5, divisa(ff) + 1.5, lim(x / ff) ** 2.6), { material: "farol", vistas: ["frente", "topo"], nu: 16, fora: 0.5 });
  capa("capo", trilha(capo, 0, cw), (v, t, y) => [-bico(y) * arc(t) * (1 - v) ** 2.2 - 6 * v ** 3 * arc(t), 3.6 * arc(t) * Math.min(1, v * 2.4)], ["frente", "topo", ...LAT]);
  const intH = Math.min(13, (pd - s) * 0.4);
  capa("entrada", vertical(0, base(0) + 3, base(0) + 3 + intH, 2), adiante(0.6), ["frente"], { material: "preto", t0: -0.62, t1: 0.62, decorativo: true });
  for (const z of [1, -1]) capa("neblina", vertical(0, base(0) + 5, base(0) + 3 + intH, 1), adiante(0.7), ["frente"], { material: "preto", t0: z * 0.7, t1: z * 0.88, decorativo: true, nu: 3 });
  capa("placa_d", vertical(0, pd - 13, pd - 2.5, 1), adiante(1.2), ["frente"], { material: "placa", t0: -0.23, t1: 0.23, decorativo: true, nu: 4 });
  for (let i = 1; i < (picape ? 3 : 4); i++) {
    const y = mix(pd, hn - 1.5, i / (picape ? 3 : 4));
    linhas.push({ vistas: ["frente"], pts: Array.from({ length: 13 }, (_, k) => { const t = mix(-G, G, k / 12); return [-bico(y) * arc(t) - 0.6, y, t * meia(0, y)] as Ponto; }) });
  }
  for (const z of [0.52, -0.52]) linhas.push({ vistas: ["topo", "frente"], pts: Array.from({ length: 9 }, (_, k) => { const v = mix(0.1, 0.97, k / 8), x = v * cw, y = capo(x); return [x - bico(y) * arc(z) * (1 - v) ** 2.2, y + 3.6 * arc(z) * Math.min(1, v * 2.4) + 0.3, z * mix(0.8, 1.12, v) * meia(x, y)] as Ponto; }) });

  // Cabine
  capa("parabrisa", trilha(teto, cw, tx), (v, t) => [-6 * arc(t) * (1 - v * 0.7), 3 * arc(t) * v], ["frente", "topo", ...LAT], { material: "vidro" });
  capa("teto", trilha(teto, tx, rf), (_, t) => [0, 3.4 * arc(t)], ["frente", "traseira", "topo", ...LAT]);
  capa("vigia", trilha(teto, rf, ex), (v, t) => [4 * arc(t) * v, 3 * arc(t) * (1 - v)], ["traseira", "topo", ...LAT], { material: "vidro" });
  const borda = furgao ? 9 : 6, alto: F = (x) => teto(x) - borda, vb: F = (x) => cinta(x) + 1.2;
  let gx = cw; while (alto(gx) < vb(gx) + 2) gx += 1;
  let gf = ex; while (alto(gf) < vb(gf) + 2) gf -= 1;
  const limVidro = furgao ? d2 - 7 : simples ? Math.min(gf, d2 - 7) : d2 - 3;
  faixa("coluna_a", cw, tx, (x) => (x < gx ? cinta(x) : alto(x)), teto, { vistas: ["frente", ...T] });
  faixa("vidro_d", gx, limVidro, vb, alto, { material: "vidro", vistas: T });
  faixa("porta_d", d1, d2, (x) => arco(x, s + 7), cinta, { vistas: T, nu: 40 });
  if (furgao) {
    const cheio: F = (x) => teto(x) - 2.5, f3 = d3 ?? d2, lampada = Math.min(H * 0.62, 134);
    faixa("coluna_b", limVidro, d2, vb, alto);
    if (d3) { faixa("porta_correr", d2, d3, (x) => arco(x, s + 7), cheio, { lados: "d", vistas: T }); faixa("lateral", d2, d3, (x) => arco(x, s + 7), cheio, { lados: "e", vistas: T }); }
    const fecho: F = (x) => (x < rf ? cheio(x) : mix(cheio(rf), H * 0.9, (x - rf) / (L - rf)));
    faixa(d3 ? "paralama_t" : "lateral", f3, L, (x) => (x > rx + Ra - 3 ? pt : arco(x, x < rx ? s + 7 : pt)), fecho, { nu: 80, nv: 14, vistas: ["traseira", ...T] });
    faixa("lanterna", L - 13, L, () => pt + 2, () => lampada, { material: "lanterna", vistas: ["traseira"], nu: 4, fora: 0.5 });
    if (p.correr) linhaLado((x) => mix(hc, cheio(d3!), 0.12) + 0 * x, d3!, L - 24);
  } else if (simples) {
    faixa("coluna_c", limVidro, ex - 0.5, (x) => cinta(x) + 0.5, (x) => (x < rf ? alto(x) : teto(x)), { vistas: T });
  } else if (p.duas) {
    const fimJ = gf - 20;
    faixa("coluna_b", d2 - 3, d2 + 3, vb, alto, { nu: 3, vistas: T, material: "preto" });
    faixa("vidro_l", d2 + 3, fimJ, vb, (x) => alto(x) - 0.5, { material: "vidro", vistas: T });
    faixa("coluna_c", fimJ, ex - 0.5, (x) => cinta(x) + 0.5, (x) => (x < rf ? alto(x) : teto(x)), { vistas: ["traseira", ...T] });
  } else {
    const fimPV = p.vl ? d3 - 2 : Math.min(d3 + (ehCarro ? 16 : -5), gf - (ehCarro ? 8 : 0));
    faixa("coluna_b", d2 - 3, d2 + 3, vb, alto, { nu: 3, vistas: T, material: "preto" });
    faixa("vidro_t", d2 + 3, fimPV, vb, alto, { material: "vidro", vistas: T });
    faixa("porta_t", d2, d3, (x) => arco(x, s + 7), cinta, { vistas: T, nu: 50 });
    let inicioC = fimPV;
    if (p.vl) {
      const l = Math.min(gf - 16, rf + 6);
      faixa("coluna_c", d3 - 2, d3 + 5, vb, alto, { nu: 3 });
      faixa("vidro_l", d3 + 5, l, vb, (x) => alto(x) - 1, { material: "vidro", vistas: T });
      inicioC = l;
    }
    faixa("coluna_c", inicioC, ex - 0.5, (x) => cinta(x) + 0.5, (x) => (x < rf ? alto(x) : teto(x)), { vistas: ["traseira", ...T] });
  }
  faixa("teto_l", tx, rf, furgao ? (x) => (x < d2 ? alto(x) : teto(x) - 2.5) : alto, teto, { vistas: T });
  if (p.robusto && ehCarro && cat !== "suv_cupe") faixa("rack", tx + 18, rf - 8, (x) => teto(x) + 0.5, (x) => teto(x) + 3.4, { material: "preto", decorativo: true, vistas: T, nv: 1 });

  // Traseira
  const lx = L - (ehCarro ? (ex < L - 45 ? 40 : 30) : 14), hL = ombro(L), br = rx + Ra - 4, atras: F = (x) => (x > br ? mix(R + Ra * 0.7, pt, lim((x - br) / 12)) : arco(x, x < rx ? s + 7 : pt));
  if (picape) faixa("cacamba_l", ex, L, atras, ombro, { nu: 70, vistas: ["traseira", "topo"] });
  else if (ehCarro) faixa("paralama_t", p.duas ? d2 : d3, L, atras, ombro, { nu: 70, vistas: ["traseira", "topo"] });
  if (!furgao) faixa("lanterna", lx, L, (x) => (picape ? pt + 3 : mix(ombro(lx) - 9, Math.max(pt + 3, dt - 34), lim((x - lx) / (L - lx)) ** 0.7)), (x) => ombro(x) - (picape ? 2 : 4), { material: "lanterna", vistas: ["traseira", "topo"], nu: 12, fora: 0.5 });
  faixa("parachoque_t", br, L, (x) => s + 4 + 7 * Math.max(0, 1 - (L - x) / 18) ** 2, (x) => mix(R + Ra * 0.7, pt, lim((x - br) / 12)), { vistas: ["traseira"], nu: 16 });
  faixa("saia", fx + Ra - 2, rx - Ra + 2, () => s, () => s + 7, { nu: 6, nv: 3, material: p.robusto ? "preto" : "lata" });
  const naCauda = (extra: number) => (_v: number, t: number, y: number): [number, number] => [cauda(y) * arc(t) + extra, 0];
  capa("parachoque_t", vertical(L, s + 11, pt), naCauda(0), ["traseira", "topo", ...LAT]);
  const larg = ehCarro ? 0.68 : 0.86, tampa = ehCarro ? "porta_malas" : "tampa_t";
  const abaulaDeck = (v: number, t: number, y: number): [number, number] => [cauda(y) * arc(t) * v ** 1.5, 1.6 * arc(t) * (1 - v)];
  if (!picape) capa(tampa, trilha(deck, ex, L, 8), abaulaDeck, ["traseira", "topo", ...LAT]);
  capa(tampa, vertical(L, pt, hL, 8), naCauda(0), ["traseira", ...LAT, ...(picape ? T : [])], { t0: -larg, t1: larg });
  for (const [suf, z] of [["e", 1], ["d", -1]] as const) {
    const topoL = furgao ? Math.min(H * 0.62, 134) : hL;
    if (ehCarro) capa(`paralama_t_${suf}`, vertical(L, pt, hL), naCauda(0), ["traseira"], { t0: z * larg, t1: z, nu: 5 });
    capa(`lanterna_${suf}`, vertical(L, ehCarro ? Math.max(pt + 3, dt - 34) : pt + 3, topoL - (furgao ? 0 : 4)), naCauda(0.4), ["traseira"], { material: "lanterna", t0: z * larg, t1: z, nu: 5 });
    if (ehCarro) capa("refletor", vertical(L, s + 17, s + 21, 1), naCauda(0.6), ["traseira"], { material: "lanterna", t0: z * 0.62, t1: z * 0.84, decorativo: true, nu: 3 });
  }
  const yp = picape || furgao ? pt + 8 : Math.max(pt + 6, mix(pt, dt, 0.35));
  capa("placa_t", vertical(L, yp, yp + 11, 1), naCauda(1), ["traseira"], { material: "placa", t0: -0.23, t1: 0.23, decorativo: true, nu: 4 });
  if (furgao) linhas.push({ vistas: ["traseira"], pts: [[L + 6, pt, 0], [L + 6, hd, 0], [ex + 4, hd, 0], [rf, rh + 3, 0]] });
  if (picape) {
    const fundo = s + 26, ate = L - 5;
    capa("cacamba", [[ex + 5, fundo], [ate, fundo]], () => [0, 0], ["topo"], { material: "preto", t0: -0.86, t1: 0.86, nu: 8 });
    for (const z of [0.86, -0.86]) paineis.push({ chave: "cacamba", material: "preto", vistas: [], malha: [ex + 5, ate].map((x) => [[x, fundo, z * meia(x, fundo)], [x, ombro(x), z * meia(x, ombro(x))]] as Ponto[]) });
    for (const z of [1, -1]) paineis.push({ chave: `cacamba_l_${z > 0 ? "e" : "d"}`, material: "lata", vistas: ["topo"], malha: [ex + 1, L].map((x) => [[x, ombro(x), z * 0.86 * meia(x, ombro(x))], [x, ombro(x) + 0.2, z * meia(x, ombro(x))]] as Ponto[]) });
    for (let i = -3; i <= 3; i++) linhas.push({ vistas: ["topo"], pts: [[ex + 9, fundo + 0.5, (i / 4) * W * 0.4], [ate - 4, fundo + 0.5, (i / 4) * W * 0.4]] });
  }
  // Maçanetas e vincos da lataria
  const maca = (x: number, lados?: string) => faixa("macaneta", x - 21, x - 6, (q) => cinta(q) - 13.5, (q) => cinta(q) - 10, { material: "cromo", decorativo: true, fora: 0.9, nu: 3, nv: 1, lados });
  maca(d2); if (!simples && !furgao && !p.duas) maca(d3 - (ehCarro ? 4 : 2)); if (p.correr) maca(d2 + 32, "d");
  if (!p.bico) linhaLado((x) => mix(divisa(ff) + 2, cinta(x) - 7, lim((x - ff) / 70) ** 0.6), Math.max(ff + 4, 30), furgao ? d2 : lx + 4);
  linhaLado((x) => s + 21 + 7 * lim((x - d1) / (rx - Ra - d1)) ** 2, Math.max(d1 + 6, fx + Ra + 4), rx - Ra - 4);

  for (const q of paineis) for (const unica of ["teto", "parachoque_d", "parachoque_t"]) if (q.chave.startsWith(unica === "teto" ? "teto_l_" : `${unica}_`)) q.chave = unica;

  const zr = W / 2 - 11;
  const rodas = LADOS.flatMap(([suf, z]) => [{ chave: `roda_d_${suf}`, x: fx, y: R, z: z * zr, raio: R }, { chave: `roda_t_${suf}`, x: rx, y: R, z: z * zr, raio: R }]);
  const em = Math.max(gx + 7, d1 + 11);
  const espelhos = LADOS.map(([suf, z]) => ({ chave: `retrovisor_${suf}`, c: [em, cinta(em) + 7, z * (meia(em, cinta(em)) + 9)] as Ponto, r: (furgao && !p.bico ? [6, 13, 9] : [8, 6.5, 11]) as Ponto }));
  // Silhueta lateral, usada para o sombreado do desenho
  const contorno: [number, number][] = [];
  for (let i = 0; i <= 90; i++) { const x = mix(0, L, i / 90); contorno.push([x, x < cw ? capo(x) : x > ex ? deck(x) : teto(x)]); }
  for (let i = 90; i >= 0; i--) { const x = mix(0, L, i / 90); contorno.push([x, x < fx - Ra ? base(x) : x > rx + Ra ? s + 4 + 7 * Math.max(0, 1 - (L - x) / 18) ** 2 : arco(x, s)]); }
  const feito = { L, H, W, paineis, rodas, espelhos, linhas, piso: s, contorno };
  cache.set(cat, feito);
  return feito;
}

/** Peças que existem em cada estilo, sem repetição. */
export function pecasDaCategoria(cat: Categoria) {
  const c = carro(cat);
  return [...new Set([...c.paineis.filter((q) => !q.decorativo), ...c.espelhos, ...c.rodas].map((q) => q.chave))];
}
