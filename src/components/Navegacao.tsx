"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ativo, CADASTROS, DA_OFICINA, PESSOAIS, PRINCIPAIS, type ItemMenu } from "@/lib/menu";
import { Icone } from "./Icone";
import { Marca } from "./Marca";

/** Notebook: menu completo. Tablet: só ícones. */
export function MenuLateral({ gerente, oficina, nome, papel }: { gerente: boolean; oficina: string; nome: string; papel: string }) {
  const c = usePathname();
  const grupo = (titulo: string, itens: ItemMenu[]) => {
    const l = itens.filter((i) => gerente || !i.gerente);
    return l.length > 0 && (
      <div><p className="mb-1 hidden px-3 text-xs font-medium text-zinc-400 lg:block">{titulo}</p>
        <ul className="space-y-0.5">{l.map((i) => {
          const a = ativo(c, i.href);
          return <li key={i.href}><Link href={i.href} title={i.nome} aria-label={i.nome} aria-current={a ? "page" : undefined} className={`flex min-h-11 items-center justify-center gap-3 rounded-xl px-3 text-[15px] lg:min-h-9 font-medium transition-colors lg:justify-start ${a ? "bg-white/12 text-white" : "text-zinc-300 hover:bg-white/6 hover:text-white"}`}>
            <Icone nome={i.icone} className={`size-5.5 ${a ? "text-[#ff4a51]" : ""}`} /><span className="hidden lg:inline">{i.nome}</span></Link></li>;
        })}</ul></div>
    );
  };
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col gap-4 overflow-y-auto bg-carvao px-3 py-4 [scrollbar-width:none] text-white md:flex lg:w-64">
      <div className="flex justify-center lg:justify-start lg:px-2"><Marca compacta /></div>
      <Link href="/orcamentos/novo" title="Novo orçamento" aria-label="Novo orçamento" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-marca font-semibold hover:bg-marca-escura"><Icone nome="novo" grosso className="size-5" /><span className="hidden lg:inline">Novo orçamento</span></Link>
      <nav aria-label="Principal" className="flex-1 space-y-4 lg:space-y-3">{grupo("Trabalho", PRINCIPAIS)}{grupo("Cadastros", CADASTROS)}{grupo("Oficina", DA_OFICINA)}{grupo("Você", PESSOAIS)}</nav>
      <div className="hidden rounded-xl bg-white/6 p-3 lg:block"><p className="truncate font-semibold">{nome}</p><p className="truncate text-sm text-zinc-300">{papel}, {oficina}</p></div>
    </aside>
  );
}

/** Celular: barra inferior com o botão de novo orçamento em destaque. */
export function BarraInferior() {
  const c = usePathname(), emMais = [...CADASTROS, ...DA_OFICINA, ...PESSOAIS].some((i) => ativo(c, i.href)) || c === "/mais";
  const item = (href: string, nome: string, icone: ItemMenu["icone"], a: boolean) => (
    <li className="flex-1"><Link href={href} aria-current={a ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${a ? "text-white" : "text-zinc-400"}`}>
      <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${a ? "bg-marca" : ""}`}><Icone nome={icone} className="size-5.5" /></span>{nome}</Link></li>
  );
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 rounded-t-3xl bg-carvao px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(0_0_0/.18)] md:hidden">
      <ul className="flex items-end">
        {item("/", "Início", "inicio", c === "/")}{item("/orcamentos", "Orçamentos", "orcamentos", ativo(c, "/orcamentos"))}
        <li className="flex-1"><Link href="/orcamentos/novo" className="flex flex-col items-center gap-1 pb-2.5 text-[11px] font-semibold text-white"><span className="-mt-6 grid size-15 place-items-center rounded-full border-4 border-fundo bg-marca shadow-lg"><Icone nome="novo" grosso className="size-7" /></span>Novo</Link></li>
        {item("/acompanhamento", "Andamento", "andamento", ativo(c, "/acompanhamento"))}{item("/mais", "Menu", "mais", emMais)}
      </ul>
    </nav>
  );
}
