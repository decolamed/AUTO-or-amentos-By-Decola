import type { NomeIcone } from "@/components/Icone";

export type ItemMenu = { href: string; nome: string; texto: string; icone: NomeIcone; gerente?: boolean };
export const PRINCIPAIS: ItemMenu[] = [
  { href: "/", nome: "Início", texto: "", icone: "inicio" }, { href: "/orcamentos", nome: "Orçamentos", texto: "", icone: "orcamentos" }, { href: "/acompanhamento", nome: "Andamento", texto: "", icone: "andamento" },
];
export const CADASTROS: ItemMenu[] = [
  { href: "/biblioteca", nome: "Veículos e peças", texto: "Modelos e desenhos", icone: "carro" }, { href: "/servicos", nome: "Serviços", texto: "Lista dos orçamentos", icone: "servicos" }, { href: "/equipe", nome: "Equipe", texto: "Pessoas e convites", icone: "equipe" },
];
export const DA_OFICINA: ItemMenu[] = [
  { href: "/configuracoes", nome: "Dados da oficina", texto: "Logo, contatos e textos", icone: "oficina", gerente: true }, { href: "/configuracoes/cores", nome: "Cores", texto: "Categorias do mapa", icone: "cores", gerente: true }, { href: "/configuracoes/modulos", nome: "Módulos", texto: "Mecânica, elétrica e mais", icone: "modulos", gerente: true },
];
export const PESSOAIS: ItemMenu[] = [
  { href: "/conta", nome: "Sua conta", texto: "Nome, senha e saída", icone: "conta" }, { href: "/bem-vindo?rever=1", nome: "Como usar", texto: "Rever a apresentação", icone: "ajuda" }, { href: "/cadastro-guiado", nome: "Cadastro guiado", texto: "Preencher passo a passo", icone: "guia", gerente: true },
];
export function ativo(caminho: string, href: string) {
  if (href === "/" || href === "/configuracoes") return caminho === href;
  return caminho === href || (caminho.startsWith(`${href}/`) && caminho !== "/orcamentos/novo");
}
