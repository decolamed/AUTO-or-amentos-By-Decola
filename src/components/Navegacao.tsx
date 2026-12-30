"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const DESENHOS: Record<string, string> = {
  "/": "M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-6h4v6",
  "/equipe": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500",
  "/configuracoes": "M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5",
  "/mais": "M4 7h16M4 12h16M4 17h16",
};

export function Navegacao({ gerente }: { gerente: boolean }) {
  const atual = usePathname();
  const itens = [["/", "Início"], ["/equipe", "Equipe"], ...(gerente ? [["/configuracoes", "Oficina"]] : []), ["/mais", "Mais"]];
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 bg-carvao pb-[env(safe-area-inset-bottom)] text-zinc-300 md:static md:pb-0">
      <ul className="mx-auto flex max-w-3xl">
        {itens.map(([href, nome]) => {
          const ativo = atual === href;
          return (
            <li key={href} className="flex-1">
              <Link href={href} aria-current={ativo ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium md:min-h-12 md:flex-row md:gap-2 md:text-sm ${ativo ? "text-white" : "hover:text-white"}`}>
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke={ativo ? "#ff2a32" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={DESENHOS[href]} /></svg>
                {nome}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
