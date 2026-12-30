export const CATEGORIAS = {
  hatch: "Hatch", sedan: "Sedã", suv: "SUV", picape_simples: "Picape cabine simples", picape: "Picape compacta",
  caminhonete: "Caminhonete", van: "Van", utilitario: "Utilitário",
} as const;
export type Categoria = keyof typeof CATEGORIAS;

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
