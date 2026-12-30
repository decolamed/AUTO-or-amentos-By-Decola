"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS: [string, string, string][] = [
  ["/", "Início", "M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-6h4v6"],
  ["/orcamentos", "Orçamentos", "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"],
  ["/orcamentos/novo", "Novo", "M12 5v14M5 12h14"],
  ["/acompanhamento", "Serviços", "M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 19.500l1.500 1L8 18.500M11 6.500h9M11 13h9M11 19.500h9"],
  ["/mais", "Mais", "M4 7h16M4 12h16M4 17h16"],
];
const DE_MAIS = ["/equipe", "/configuracoes", "/conta", "/biblioteca", "/servicos"];

export function Navegacao() {
  const c = usePathname();
  const ativo = (h: string) => (h === "/" || h === "/orcamentos/novo" ? c === h : h === "/orcamentos" ? c.startsWith(h) && c !== "/orcamentos/novo" : h === "/mais" ? c === h || DE_MAIS.some((d) => c.startsWith(d)) : c.startsWith(h));
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 bg-carvao pb-[env(safe-area-inset-bottom)] text-zinc-300 md:static md:pb-0">
      <ul className="mx-auto flex max-w-3xl">
        {ITENS.map(([href, nome, d]) => {
          const a = ativo(href), novo = href === "/orcamentos/novo";
          return (
            <li key={href} className="flex-1"><Link href={href} aria-current={a ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium md:min-h-12 md:flex-row md:gap-2 md:text-sm ${a || novo ? "text-white" : "hover:text-white"}`}>
              <span className={novo ? "grid size-9 place-items-center rounded-full bg-marca" : ""}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke={a && !novo ? "#ff2a32" : "currentColor"} strokeWidth={novo ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg></span>
              {nome}</Link></li>
          );
        })}
      </ul>
    </nav>
  );
}
