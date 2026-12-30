import Link from "next/link";
import { Sair } from "@/components/Sair";
import { contexto } from "@/lib/contexto";

export const metadata = { title: "Mais" };
export default async function Mais() {
  const { gerente } = await contexto();
  const itens: [string, string, string, boolean?][] = [
    ["/equipe", "Equipe", "Pessoas e convites"], ["/biblioteca", "Veículos e peças", "Biblioteca da oficina"], ["/servicos", "Serviços", "Lista usada nos orçamentos"],
    ["/configuracoes", "Dados da oficina", "Logo, contatos e documentos", true], ["/configuracoes/cores", "Cores dos serviços", "Categorias do mapa do veículo", true], ["/configuracoes/modulos", "Módulos adicionais", "Mecânica, elétrica, polimento e outros", true],
    ["/conta", "Sua conta", "Nome, senha, sair da oficina e apagar conta"],
  ];
  return (
    <>
      <h1 className="font-titulo text-3xl font-bold">Mais</h1>
      <ul className="cartao divide-y divide-linha py-1">{itens.filter((i) => gerente || !i[3]).map(([h, n, d]) => <li key={h}><Link href={h} className="flex min-h-16 items-center justify-between gap-3"><span><span className="block font-semibold">{n}</span><span className="text-sm text-apoio">{d}</span></span><span aria-hidden>→</span></Link></li>)}</ul>
      <Sair />
    </>
  );
}
