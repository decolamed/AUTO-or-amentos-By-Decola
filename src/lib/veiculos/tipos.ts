export const GRUPOS = { hatch: "Hatch", sedan: "Sedã", suv: "SUV e minivan", picape: "Picape", van: "Van e utilitário" } as const;
export type Grupo = keyof typeof GRUPOS;

/** Estilos de desenho. São desenhos próprios, com as proporções de cada tipo de carro, sem copiar marcas. */
export const ESTILOS = {
  hatch_mini: ["Hatch subcompacto", "hatch"], hatch_classico: ["Hatch popular", "hatch"], hatch_duas: ["Hatch 2 portas", "hatch"],
  hatch_quadrado: ["Hatch quadrado", "hatch"], hatch: ["Hatch médio", "hatch"], hatch_alto: ["Hatch alto", "hatch"],
  sedan_compacto: ["Sedã compacto", "sedan"], sedan: ["Sedã médio", "sedan"], sedan_classico: ["Sedã clássico", "sedan"],
  suv_compacto: ["SUV compacto", "suv"], suv_quadrado: ["SUV quadrado", "suv"], suv: ["SUV médio", "suv"], suv_cupe: ["SUV cupê", "suv"],
  suv_grande: ["SUV grande", "suv"], minivan: ["Minivan", "suv"],
  picape_simples: ["Picape leve, cabine simples", "picape"], picape: ["Picape leve, cabine dupla", "picape"], picape_media: ["Picape intermediária", "picape"],
  caminhonete_simples: ["Caminhonete, cabine simples", "picape"], caminhonete: ["Caminhonete, cabine dupla", "picape"], caminhonete_grande: ["Caminhonete grande", "picape"],
  utilitario: ["Furgão pequeno", "van"], multivan: ["Furgão com vidros", "van"], van_media: ["Van média", "van"], van: ["Van grande", "van"], van_classica: ["Van clássica", "van"],
} as const satisfies Record<string, readonly [string, Grupo]>;
export type Categoria = keyof typeof ESTILOS;
export const CATEGORIAS = Object.fromEntries(Object.entries(ESTILOS).map(([k, v]) => [k, v[0]])) as Record<Categoria, string>;
export const grupoDe = (c: Categoria): Grupo => ESTILOS[c][1];

// Cada modelo usa o desenho mais parecido. Quem não está aqui usa o desenho do cadastro.
const POR_MODELO: Partial<Record<Categoria, string>> = {
  hatch_mini: "mobi,kwid,up!,500,march,dolphin mini,picanto,qq", hatch_classico: "gol,palio,celta,corsa,206,207,clio,ka,fiesta,etios", hatch_quadrado: "uno",
  hatch_alto: "fit,fox,sandero,agile,aircross", sedan_compacto: "siena,grand siena,cronos,voyage,virtus,onix plus,prisma,classic,cobalt,ka sedan,etios sedan,yaris sedan,city,hb20s,logan,versa,linea",
  sedan_classico: "santana,vectra,monza", suv_compacto: "pulse,t-cross,tracker,ecosport,hr-v,wr-v,creta,captur,kardian,kicks,2008,asx,yuan plus", suv_quadrado: "renegade,duster",
  suv_cupe: "nivus,fastback,c4 cactus", suv_grande: "sw4,trailblazer,commander,pajero,santa fe", minivan: "spin,livina,meriva,zafira,idea",
  picape_media: "toro,oroch,maverick,rampage", caminhonete_grande: "1500,2500,silverado,f-150", multivan: "doblo,doblò", van_media: "expert,jumpy,scudo,vito", van_classica: "kombi",
};
const MAPA = new Map(Object.entries(POR_MODELO).flatMap(([c, l]) => l!.split(",").map((m) => [m, c as Categoria] as const)));
export const desenhoDoModelo = (modelo: string, categoria: string): Categoria => MAPA.get(modelo.trim().toLowerCase()) ?? (ehCategoria(categoria) ? categoria : "hatch");

export const VISTAS = { esquerda: "Lateral esquerda", direita: "Lateral direita", frente: "Frente", traseira: "Traseira", topo: "Superior" } as const;
export type Vista = keyof typeof VISTAS;

export const ehCategoria = (c: unknown): c is Categoria => typeof c === "string" && c in CATEGORIAS;

const NOMES: Record<string, string> = {
  capo: "Capô", teto: "Teto", parachoque_d: "Para-choque dianteiro", parachoque_t: "Para-choque traseiro",
  porta_malas: "Porta-malas", tampa_t: "Tampa traseira", grade: "Grade dianteira", parabrisa: "Para-brisa",
  vigia: "Vidro traseiro", cacamba: "Caçamba (interior)",
};
// Peças com lado: o final _e ou _d indica esquerda ou direita do motorista.
const COM_LADO: Record<string, string> = {
  porta_d: "Porta dianteira", porta_t: "Porta traseira", paralama_d: "Para-lama dianteiro", paralama_t: "Para-lama traseiro",
  coluna_a: "Coluna dianteira", coluna_b: "Coluna central", coluna_c: "Coluna traseira", retrovisor: "Retrovisor",
  farol: "Farol", lanterna: "Lanterna", vidro_d: "Vidro da porta dianteira", vidro_t: "Vidro da porta traseira",
  vidro_l: "Vidro lateral traseiro", saia: "Caixa de ar", lateral: "Lateral", porta_correr: "Porta de correr",
  cacamba_l: "Lateral da caçamba", roda_d: "Roda dianteira", roda_t: "Roda traseira",
};
const MASCULINO = /^(paralama|retrovisor|farol|vidro_l)/;

export function nomePeca(chave: string) {
  if (NOMES[chave]) return NOMES[chave];
  const base = COM_LADO[chave.slice(0, -2)];
  if (!base) return chave;
  const m = MASCULINO.test(chave), esq = chave.endsWith("_e");
  return `${base} ${esq ? (m ? "esquerdo" : "esquerda") : m ? "direito" : "direita"}`;
}
