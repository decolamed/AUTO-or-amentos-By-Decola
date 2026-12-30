import { categoriaDe, coresDasPecas, dataBR, legenda, nomeDaPeca, centavos, reais, SEM_CATEGORIA, type Documento } from "./orcamento";
import { svgTexto } from "./veiculos/desenho";
import { CATEGORIAS, VISTAS, type Vista } from "./veiculos/tipos";

// O mesmo layout gera o PDF (texto de verdade) e as imagens para WhatsApp.
type Op =
  | { t: "texto"; x: number; y: number; txt: string; tam: number; n?: boolean; cor?: string; al?: "d" | "c" }
  | { t: "caixa"; x: number; y: number; w: number; h: number; fundo?: string; borda?: string }
  | { t: "img"; x: number; y: number; w: number; h: number; id: string };
export type Pagina = Op[];
type Medir = (txt: string, tam: number, negrito?: boolean) => number;
export type Imagens = Map<string, HTMLCanvasElement>;
const LARG = 595, ALT = 842, M = 36, UTIL = LARG - 2 * M, FIM = ALT - 58;
const TINTA = "#17181b", APOIO = "#50545c", LINHA = "#d5d8de";

export function montar(doc: Documento, imagens: Map<string, { width: number; height: number }>, medir: Medir): Pagina[] {
  const { oficina: of, orcamento: o } = doc, cor = /^#[0-9a-f]{6}$/i.test(of.brand_color) ? of.brand_color : "#D90A12";
  const paginas: Pagina[] = [[]];
  let p = paginas[0], y = M;
  const nova = () => { p = []; paginas.push(p); y = M; p.push({ t: "texto", x: M, y, txt: `${of.name} | Orçamento ${o.code}`, tam: 9, cor: APOIO }); y += 22; };
  const cabe = (h: number) => { if (y + h > FIM) { nova(); return true; } return false; };
  const quebrar = (txt: string, tam: number, larg: number, n?: boolean) => {
    const linhas: string[] = [];
    for (const par of txt.split(/\r?\n/)) {
      let l = "";
      for (let palavra of par.split(/\s+/)) {
        while (medir(palavra, tam, n) > larg) {
          let k = palavra.length - 1; while (k > 1 && medir(palavra.slice(0, k), tam, n) > larg) k--;
          if (l) { linhas.push(l); l = ""; }
          linhas.push(palavra.slice(0, k)); palavra = palavra.slice(k);
        }
        if (l && medir(`${l} ${palavra}`, tam, n) > larg) { linhas.push(l); l = palavra; } else l = l ? `${l} ${palavra}` : palavra;
      }
      linhas.push(l);
    }
    return linhas;
  };
  const texto = (x: number, yy: number, txt: string, tam: number, op: Partial<{ n: boolean; cor: string; al: "d" | "c" }> = {}) => p.push({ t: "texto", x, y: yy, txt, tam, ...op });
  const titulo = (txt: string) => { cabe(44); texto(M, y, txt, 12.5, { n: true }); p.push({ t: "caixa", x: M, y: y + 17, w: 26, h: 2, fundo: cor }); y += 28; };
  const encaixar = (id: string, x: number, yy: number, w: number, h: number) => {
    const im = imagens.get(id); if (!im) return;
    const k = Math.min(w / im.width, h / im.height), a = im.width * k, b = im.height * k;
    p.push({ t: "img", id, x: x + (w - a) / 2, y: yy + (h - b) / 2, w: a, h: b });
  };

  // Cabeçalho
  p.push({ t: "caixa", x: 0, y: 0, w: LARG, h: 6, fundo: cor });
  const temLogo = imagens.has("logo");
  if (temLogo) { const im = imagens.get("logo")!, k = Math.min(190 / im.width, 84 / im.height); p.push({ t: "img", id: "logo", x: M, y, w: im.width * k, h: im.height * k }); }
  else quebrar(of.name, 20, 300, true).slice(0, 3).forEach((l, i) => texto(M, y + 8 + i * 24, l, 20, { n: true }));
  texto(LARG - M, y + 4, "ORÇAMENTO", 9, { cor: APOIO, al: "d" });
  texto(LARG - M, y + 16, o.code, 21, { n: true, al: "d" });
  texto(LARG - M, y + 44, `Data: ${dataBR(o.created_at)}`, 10, { al: "d" });
  if (o.valid_until) texto(LARG - M, y + 58, `Válido até ${dataBR(o.valid_until)}`, 10, { al: "d" });
  y += 90;
  y += 4;

  // Oficina: bloco próprio, com letra grande, para ninguém confundir com os dados do cliente
  const contatos = [of.phone && `Telefone: ${of.phone}`, of.whatsapp && `WhatsApp: ${of.whatsapp}`].filter(Boolean).join("   |   ");
  const linhasOficina = [contatos, of.address && `Endereço: ${of.address}`, of.email && `E-mail: ${of.email}`, of.extra_info?.trim()]
    .filter((l): l is string => !!l).flatMap((l) => quebrar(l, 11, UTIL - 32));
  const nomeOficina = quebrar(of.name, 14, UTIL - 32, true), ho = 30 + nomeOficina.length * 18 + linhasOficina.length * 16;
  p.push({ t: "caixa", x: M, y, w: UTIL, h: ho, fundo: "#f3f4f6" }, { t: "caixa", x: M, y, w: 5, h: ho, fundo: cor });
  texto(M + 18, y + 9, "OFICINA RESPONSÁVEL", 9, { cor: APOIO, n: true });
  nomeOficina.forEach((l, i) => texto(M + 18, y + 22 + i * 18, l, 14, { n: true }));
  linhasOficina.forEach((l, i) => texto(M + 18, y + 24 + nomeOficina.length * 18 + i * 16, l, 11));
  y += ho + 12;

  // Cliente e veículo
  const meio = (UTIL - 12) / 2;
  const cli = [...quebrar(o.client_name || "Não informado", 11, meio - 24, true), ...(o.client_phone ? [o.client_phone] : [])];
  const vei = quebrar([o.brand, o.model].filter(Boolean).join(" ") || CATEGORIAS[categoriaDe(o.vehicle_category)], 11, meio - 24, true);
  const det = quebrar([o.year && `Ano: ${o.year}`, o.color && `Cor: ${o.color}`, o.plate && `Placa: ${o.plate}`].filter(Boolean).join(", "), 9.5, meio - 24);
  const hc = 34 + Math.max(cli.length, vei.length + det.length) * 15;
  for (const [i, nome, linhas, fortes] of [[0, "CLIENTE", cli, o.client_phone ? cli.length - 1 : cli.length], [1, "VEÍCULO", [...vei, ...det], vei.length]] as const) {
    const x = M + i * (meio + 12);
    p.push({ t: "caixa", x, y, w: meio, h: hc, borda: LINHA, fundo: "#ffffff" });
    texto(x + 12, y + 10, nome, 8.5, { cor: APOIO, n: true });
    linhas.forEach((l, j) => texto(x + 12, y + 25 + j * 15, l, j < fortes ? 11 : 9.5, { n: j < fortes }));
  }
  y += hc + 18;

  // Mapa do veículo e legenda
  titulo("Mapa do veículo");
  const hm = 112;
  encaixar("esquerda", M, y, UTIL / 2 - 8, hm); encaixar("direita", M + UTIL / 2 + 8, y, UTIL / 2 - 8, hm);
  y += hm + 2; texto(M + UTIL / 4, y, VISTAS.esquerda, 8.5, { cor: APOIO, al: "c" }); texto(M + UTIL * 0.75, y, VISTAS.direita, 8.5, { cor: APOIO, al: "c" });
  y += 18;
  encaixar("frente", M, y, UTIL * 0.27, 92); encaixar("traseira", M + UTIL * 0.28, y, UTIL * 0.27, 92); encaixar("topo", M + UTIL * 0.57, y, UTIL * 0.43, 92);
  y += 94; texto(M + UTIL * 0.135, y, VISTAS.frente, 8.5, { cor: APOIO, al: "c" }); texto(M + UTIL * 0.415, y, VISTAS.traseira, 8.5, { cor: APOIO, al: "c" }); texto(M + UTIL * 0.785, y, VISTAS.topo, 8.5, { cor: APOIO, al: "c" });
  y += 20;
  let lx = M;
  for (const c of legenda(doc.pecas, doc.categorias)) {
    const w = 18 + medir(c.name, 9.5) + 16;
    if (lx + w > LARG - M) { lx = M; y += 16; }
    p.push({ t: "caixa", x: lx, y: y + 0.5, w: 11, h: 11, fundo: c.color, borda: "#22252b" }); texto(lx + 17, y, c.name, 9.5); lx += w;
  }
  y += 28;

  // Serviços por peça
  titulo("Serviços por peça");
  const cat = new Map(doc.categorias.map((c) => [c.id, c]));
  for (const pc of doc.pecas.filter((q) => q.services.length)) {
    const cab = (cont: boolean) => {
      p.push({ t: "caixa", x: M, y, w: UTIL, h: 21, fundo: "#eceef1" });
      texto(M + 10, y + 5.5, quebrar(pc.name + (cont ? " (continuação)" : ""), 10.5, UTIL - 130, true)[0], 10.5, { n: true });
      texto(LARG - M - 10, y + 5.5, reais(pc.services.reduce((a, s) => a + centavos(s.amount), 0)), 10.5, { n: true, al: "d" });
      y += 25;
    };
    cabe(52); cab(false);
    for (const s of pc.services) {
      const c = cat.get(s.category_id ?? "") ?? SEM_CATEGORIA;
      const l1 = quebrar(s.name, 10, UTIL - 220), l2 = s.description ? quebrar(s.description, 9, UTIL - 130) : [];
      const h = l1.length * 14 + l2.length * 12 + 6;
      if (cabe(h)) cab(true);
      p.push({ t: "caixa", x: M + 10, y: y + 1.5, w: 9, h: 9, fundo: c.color, borda: "#22252b" });
      l1.forEach((l, i) => texto(M + 26, y + i * 14, l, 10));
      texto(LARG - M - 100, y, quebrar(c.name, 8.5, 105)[0], 8.5, { cor: APOIO, al: "d" });
      texto(LARG - M - 10, y, reais(centavos(s.amount)), 10, { al: "d" });
      l2.forEach((l, i) => texto(M + 26, y + l1.length * 14 + i * 12, l, 9, { cor: APOIO }));
      y += h;
    }
    y += 6;
  }
  cabe(86); y += 4;
  const xt = LARG - M - 240;
  texto(xt, y, "Total dos serviços", 10.5); texto(LARG - M - 10, y, reais(centavos(o.subtotal)), 10.5, { al: "d" }); y += 18;
  if (centavos(o.discount_amount) > 0) { texto(xt, y, "Desconto", 10.5); texto(LARG - M - 10, y, `- ${reais(centavos(o.discount_amount))}`, 10.5, { al: "d" }); y += 18; }
  p.push({ t: "caixa", x: xt - 10, y, w: 250, h: 32, fundo: "#17181b" });
  texto(xt, y + 9, "Valor total", 13, { n: true, cor: "#ffffff" }); texto(LARG - M - 10, y + 8, reais(centavos(o.total)), 15, { n: true, cor: "#ffffff", al: "d" });
  y += 50;

  const bloco = (nome: string, txt: string) => {
    if (!txt.trim()) return;
    titulo(nome);
    for (const l of quebrar(txt.trim(), 10, UTIL)) { cabe(14); if (l) texto(M, y, l, 10); y += 14; }
    y += 12;
  };
  bloco("Garantia", o.warranty); bloco("Observações", o.notes);

  const fotos = doc.fotos.filter((f) => imagens.has(f.id));
  if (fotos.length) {
    const w = (UTIL - 14) / 2, h = 178;
    cabe(h + 74); titulo("Fotografias");
    for (let i = 0; i < fotos.length; i += 2) {
      cabe(h + 34);
      fotos.slice(i, i + 2).forEach((f, j) => {
        const x = M + j * (w + 14);
        p.push({ t: "caixa", x, y, w, h, fundo: "#f3f4f6" }); encaixar(f.id, x, y, w, h);
        texto(x, y + h + 5, quebrar(nomeDaPeca(f.part_key, doc.pecas) + (f.caption ? `: ${f.caption}` : ""), 9, w)[0], 9);
      });
      y += h + 30;
    }
  }

  const rodape = [of.name, of.phone, of.whatsapp && `WhatsApp ${of.whatsapp}`].filter(Boolean).join(" | ");
  paginas.forEach((pg, i) => {
    p = pg;
    pg.push({ t: "caixa", x: M, y: ALT - 46, w: UTIL, h: 0.8, fundo: LINHA });
    texto(M, ALT - 37, quebrar(rodape, 10.5, UTIL - 50, true)[0], 10.5, { n: true });
    texto(LARG - M, ALT - 37, `${i + 1} de ${paginas.length}`, 10, { cor: APOIO, al: "d" });
  });
  return paginas;
}

function telaDe(img: CanvasImageSource, w: number, h: number, max: number, fundo?: string) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext("2d")!;
  if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, c.width, c.height); }
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function abrir(url: string, max: number, fundo?: string) {
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = url;
  await img.decode();
  return telaDe(img, img.naturalWidth, img.naturalHeight, max, fundo);
}

export async function carregarImagens(doc: Documento, logo: string | null): Promise<Imagens> {
  const mapa: Imagens = new Map(), cores = coresDasPecas(doc.pecas, doc.categorias), cat = categoriaDe(doc.orcamento.vehicle_category);
  const tarefas = (Object.keys(VISTAS) as Vista[]).map(async (v) => {
    mapa.set(v, await abrir(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgTexto(cat, v, cores, 1300))}`, 1300));
  });
  if (logo) tarefas.push(abrir(logo, 900).then((c) => void mapa.set("logo", c)).catch(() => undefined));
  await Promise.all(tarefas);
  const falhas = await Promise.all(doc.fotos.map((f) => abrir(f.url, 1100, "#fff").then((c) => { mapa.set(f.id, c); return 0; }).catch(() => 1)));
  if (falhas.some(Boolean)) throw new Error("fotos");
  return mapa;
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const bytes = (c: HTMLCanvasElement, tipo: string) => new Promise<ArrayBuffer>((ok, erro) => c.toBlob((b) => (b ? b.arrayBuffer().then(ok, erro) : erro(new Error("imagem"))), tipo, 0.86));

export async function fontes() {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica), negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const aceitos = new Set(normal.getCharacterSet());
  // Emojis e símbolos fora da fonte são retirados para o documento nunca falhar.
  const limpar = (t: string) => [...t.normalize("NFC")].map((c) => (aceitos.has(c.codePointAt(0)!) ? c : /\s/.test(c) ? " " : "")).join("");
  const medir: Medir = (t, tam, n) => (n ? negrito : normal).widthOfTextAtSize(limpar(t), tam);
  return { pdf, normal, negrito, limpar, medir };
}

export async function gerarPdf(doc: Documento, imagens: Imagens) {
  const { rgb: cor } = await import("pdf-lib"), { pdf, normal, negrito, limpar, medir } = await fontes();
  pdf.setTitle(`Orçamento ${doc.orcamento.code}`); pdf.setAuthor(doc.oficina.name); pdf.setLanguage("pt-BR");
  const fotos = new Set(doc.fotos.map((f) => f.id)), emb = new Map<string, Awaited<ReturnType<typeof pdf.embedPng>>>();
  for (const [id, c] of imagens) emb.set(id, fotos.has(id) ? await pdf.embedJpg(await bytes(c, "image/jpeg")) : await pdf.embedPng(await bytes(c, "image/png")));
  for (const ops of montar(doc, imagens, medir)) {
    const pg = pdf.addPage([LARG, ALT]);
    for (const o of ops) {
      if (o.t === "caixa") pg.drawRectangle({ x: o.x, y: ALT - o.y - o.h, width: o.w, height: o.h, ...(o.fundo ? { color: cor(...rgb(o.fundo)) } : {}), ...(o.borda ? { borderColor: cor(...rgb(o.borda)), borderWidth: 0.8 } : {}) });
      else if (o.t === "img") pg.drawImage(emb.get(o.id)!, { x: o.x, y: ALT - o.y - o.h, width: o.w, height: o.h });
      else {
        const w = o.al ? medir(o.txt, o.tam, o.n) : 0;
        pg.drawText(limpar(o.txt), { x: o.x - (o.al === "d" ? w : o.al === "c" ? w / 2 : 0), y: ALT - o.y - o.tam * 0.93, size: o.tam, font: o.n ? negrito : normal, color: cor(...rgb(o.cor ?? TINTA)) });
      }
    }
  }
  return new Blob([(await pdf.save()) as BlobPart], { type: "application/pdf" });
}

export async function gerarImagens(doc: Documento, imagens: Imagens) {
  const { medir, limpar } = await fontes(), k = 2.4, saida: Blob[] = [];
  for (const ops of montar(doc, imagens, medir)) {
    const c = document.createElement("canvas"); c.width = Math.round(LARG * k); c.height = Math.round(ALT * k);
    const g = c.getContext("2d")!; g.scale(k, k); g.fillStyle = "#fff"; g.fillRect(0, 0, LARG, ALT); g.imageSmoothingQuality = "high";
    for (const o of ops) {
      if (o.t === "caixa") {
        if (o.fundo) { g.fillStyle = o.fundo; g.fillRect(o.x, o.y, o.w, o.h); }
        if (o.borda) { g.strokeStyle = o.borda; g.lineWidth = 0.8; g.strokeRect(o.x, o.y, o.w, o.h); }
      } else if (o.t === "img") g.drawImage(imagens.get(o.id)!, o.x, o.y, o.w, o.h);
      else {
        g.font = `${o.n ? "bold " : ""}${o.tam}px Helvetica, Arial, sans-serif`; g.fillStyle = o.cor ?? TINTA;
        g.textAlign = o.al === "d" ? "right" : o.al === "c" ? "center" : "left"; g.textBaseline = "alphabetic";
        const t = limpar(o.txt); if (t) g.fillText(t, o.x, o.y + o.tam * 0.93, medir(o.txt, o.tam, o.n) + 1);
      }
    }
    saida.push(new Blob([await bytes(c, "image/jpeg")], { type: "image/jpeg" }));
  }
  return saida;
}
