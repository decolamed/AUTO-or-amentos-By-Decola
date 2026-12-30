import { ehCategoria, nomePeca, type Categoria } from "./veiculos/tipos";

export type Status = "draft" | "sent" | "approved" | "declined" | "expired";
export type Execucao = "waiting" | "in_progress" | "done";
export const STATUS: Record<Status, { nome: string; classe: string }> = {
  draft: { nome: "Em elaboração", classe: "bg-zinc-200 text-zinc-900" },
  sent: { nome: "Enviado", classe: "bg-sky-100 text-sky-900" },
  approved: { nome: "Aprovado", classe: "bg-green-100 text-green-900" },
  declined: { nome: "Recusado", classe: "bg-red-100 text-red-900" },
  expired: { nome: "Expirado", classe: "bg-orange-100 text-orange-900" },
};
export const EXECUCAO: Record<Execucao, string> = { waiting: "Aguardando início", in_progress: "Em andamento", done: "Concluído" };
export const MODULOS: Record<string, string> = {
  mecanica: "Mecânica geral", eletrica: "Elétrica automotiva", polimento: "Polimento", martelinho: "Martelinho de ouro",
  rodas: "Recuperação de rodas", estetica: "Estética automotiva", outros: "Outros serviços",
};
export const SEM_CATEGORIA = { id: "", name: "Sem categoria", color: "#6b7280" };

export type CategoriaServico = { id: string; name: string; color: string };
export type ServicoCatalogo = { id: string; name: string; description: string | null; category_id: string | null };
export type VeiculoCatalogo = { id: string; brand: string; model: string; category: string; year_from: number | null; year_to: number | null };

/** Valores sempre em centavos inteiros na tela; o banco recalcula tudo ao salvar. */
export type Servico = { name: string; description: string; amount: number; category_id: string | null };
export type Peca = { key: string; name: string; services: Servico[] };
export type Dados = {
  client_name: string; client_phone: string; brand: string; model: string; year: string; color: string; plate: string;
  vehicle_category: Categoria; notes: string; warranty: string; valid_until: string;
  discount_type: "fixed" | "percent"; discount_value: number; parts: Peca[];
};
export const dadosVazios = (notes = ""): Dados => ({
  client_name: "", client_phone: "", brand: "", model: "", year: "", color: "", plate: "", vehicle_category: "hatch",
  notes, warranty: "", valid_until: "", discount_type: "fixed", discount_value: 0, parts: [],
});

/** Link do cliente: número do orçamento e código, como 0001-k7m2xq9p. */
export const LINK_CLIENTE = /^\d{4,9}-[a-z0-9]{8}$/;
export const subtotalPeca = (p: Peca) => p.services.reduce((a, s) => a + s.amount, 0);
export function totais(d: Pick<Dados, "parts" | "discount_type" | "discount_value">) {
  const subtotal = d.parts.reduce((a, p) => a + subtotalPeca(p), 0);
  // discount_value: centavos (fixo) ou centésimos de ponto percentual (10% = 1000)
  const bruto = d.discount_type === "percent" ? Math.round((subtotal * d.discount_value) / 10000) : d.discount_value;
  const desconto = Math.min(subtotal, bruto);
  return { subtotal, desconto, total: subtotal - desconto };
}
export const paraBanco = (d: Dados) => ({
  ...d, discount_value: d.discount_value / 100,
  parts: d.parts.map((p) => ({ ...p, services: p.services.map((s) => ({ ...s, amount: s.amount / 100 })) })),
});
export const centavos = (v: number | string | null | undefined) => Math.round(Number(v ?? 0) * 100);
const FORMATO = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const numero = (c: number) => FORMATO.format(c / 100);
export const reais = (c: number) => `R$ ${numero(c)}`;
/** Entende "1200", "1.200", "1.200,50" e "1200.50". */
export function lerValor(texto: string) {
  let t = texto.replace(/[^\d.,]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const v = Math.round(parseFloat(t) * 100);
  return Number.isFinite(v) ? Math.min(v, 999999999) : 0;
}

export type Documento = {
  oficina: { name: string; logo_path: string | null; phone: string | null; whatsapp: string | null; address: string | null; email: string | null; extra_info: string | null; brand_color: string };
  orcamento: {
    code: string; status: Status; client_name: string; client_phone: string; brand: string; model: string; year: string; color: string; plate: string;
    vehicle_category: string; notes: string; warranty: string; valid_until: string | null; subtotal: number; discount_amount: number; total: number;
    version: number; created_at: string; answered_at: string | null;
  };
  pecas: { key: string; name: string; services: { name: string; description: string; amount: number; category_id: string | null }[] }[];
  categorias: CategoriaServico[];
  fotos: { id: string; part_key: string | null; caption: string; url: string }[];
};

export const categoriaDe = (c: string): Categoria => (ehCategoria(c) ? c : "hatch");
export function coresDasPecas(pecas: { key: string; services: { category_id: string | null }[] }[], categorias: CategoriaServico[]) {
  const mapa = new Map(categorias.map((c) => [c.id, c.color]));
  return Object.fromEntries(pecas.filter((p) => p.services.length).map((p) => [p.key, [...new Set(p.services.map((s) => mapa.get(s.category_id ?? "") ?? SEM_CATEGORIA.color))]]));
}
export function legenda(pecas: { services: { category_id: string | null }[] }[], categorias: CategoriaServico[]) {
  const usadas = new Set(pecas.flatMap((p) => p.services.map((s) => s.category_id ?? "")));
  const lista = categorias.filter((c) => usadas.has(c.id));
  return [...usadas].some((id) => !categorias.some((c) => c.id === id)) ? [...lista, SEM_CATEGORIA] : lista;
}
export const nomeDaPeca = (chave: string | null, pecas: { key: string; name: string }[]) =>
  !chave ? "Geral" : pecas.find((p) => p.key === chave)?.name ?? (chave.startsWith("x_") ? "Peça removida" : nomePeca(chave));

export const dataBR = (d: string) => (d.length === 10 ? d.split("-").reverse().join("/") : new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }));
export const dataHoraBR = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
export function linkWhats(telefone: string, mensagem: string) {
  const n = telefone.replace(/\D/g, "").replace(/^0+/, "");
  const destino = n.length === 10 || n.length === 11 ? `55${n}` : n.length >= 12 ? n : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`;
}
export const MENSAGEM_PADRAO = "Olá, {cliente}! Aqui está o orçamento {numero} da {oficina}:\n{link}\n\nVocê pode ver os detalhes, aprovar ou recusar por essa página.";
export function mensagemEnvio(modelo: string | null, v: { cliente: string; numero: string; oficina: string; link: string }) {
  const m = (modelo?.trim() || MENSAGEM_PADRAO)
    .replaceAll("{cliente}", v.cliente.split(" ")[0]).replaceAll("{numero}", v.numero).replaceAll("{oficina}", v.oficina);
  return m.includes("{link}") ? m.replaceAll("{link}", v.link) : `${m}\n${v.link}`;
}

/** Validade quando ninguém escolhe a data. A regra fica no banco (0010_validade_padrao.sql). */
export const DIAS_VALIDADE = 10;
/** Data de hoje mais `n` dias, no formato do campo de data. */
export function daquiA(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
