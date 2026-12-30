import Link from "next/link";
import { Icone } from "@/components/Icone";
import { BotaoInstalar } from "@/components/Instalar";
import { Sair } from "@/components/Sair";
import { contexto, NOME_PAPEL } from "@/lib/contexto";
import { CADASTROS, DA_OFICINA, PESSOAIS, type ItemMenu } from "@/lib/menu";

export const metadata = { title: "Menu" };
export default async function Menu() {
  const { gerente, usuario, oficina, papel } = await contexto();
  const iniciais = usuario.nome.split(/\s+/).filter(Boolean).map((p) => p[0]).filter((_, i, l) => i === 0 || i === l.length - 1).join("").toUpperCase();
  const grupo = (titulo: string, itens: ItemMenu[]) => {
    const l = itens.filter((i) => gerente || !i.gerente);
    return l.length > 0 && (
      <section><h2 className="titulo mb-3">{titulo}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{l.map((i) => (
          <li key={i.href}><Link href={i.href} className="cartao flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-md">
            <span className="grid size-11 place-items-center rounded-xl bg-carvao text-white"><Icone nome={i.icone} /></span>
            <span><span className="block font-semibold leading-tight">{i.nome}</span><span className="text-sm text-apoio">{i.texto}</span></span></Link></li>))}</ul></section>
    );
  };
  return (
    <div className="max-w-3xl space-y-7">
      <h1 className="sr-only">Menu</h1>
      <Link href="/conta" className="flex items-center gap-4 rounded-2xl bg-grafite p-4 text-white">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-marca font-titulo text-2xl font-bold">{iniciais}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{usuario.nome}</span><span className="block truncate text-sm text-zinc-300">{NOME_PAPEL[papel]}, {oficina.name}</span></span><Icone nome="seta" className="size-5 text-zinc-400" /></Link>
      <BotaoInstalar className="botao-claro w-full min-h-13 text-base" />
      {grupo("Cadastros", CADASTROS)}{grupo("Oficina", DA_OFICINA)}{grupo("Você", PESSOAIS)}
      <Sair />
    </div>
  );
}
