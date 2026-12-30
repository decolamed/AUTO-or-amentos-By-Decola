import Link from "next/link";
import { recuperarOrcamento } from "@/app/acoes-orcamento";
import { AoVivo } from "@/components/AoVivo";
import { Formulario } from "@/components/Formulario";
import { ItemOrcamento } from "@/components/ItemOrcamento";
import { Pendentes } from "@/components/Pendentes";
import { contexto } from "@/lib/contexto";
import { CAMPOS_LISTA, type ItemLista } from "@/lib/dados";
import { STATUS } from "@/lib/orcamento";

export const metadata = { title: "Orçamentos" };
const POR_PAGINA = 30;

export default async function Orcamentos({ searchParams }: { searchParams: Promise<{ q?: string; s?: string; p?: string }> }) {
  const sp = await searchParams, { supabase, oficina } = await contexto();
  const q = String(sp.q ?? "").replace(/[^\p{L}\p{N}\s-]/gu, " ").trim().slice(0, 60), s = String(sp.s ?? ""), pagina = Math.max(1, Number(sp.p) || 1);
  let c = supabase.from("budgets_view").select(CAMPOS_LISTA, { count: "exact" }).eq("organization_id", oficina.id).order("updated_at", { ascending: false }).range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  c = s === "excluidos" ? c.not("deleted_at", "is", null) : c.is("deleted_at", null);
  if (s in STATUS) c = c.eq("status", s);
  if (q) c = c.or(["client_name", "code", "plate", "brand", "model"].map((k) => `${k}.ilike.*${q}*`).join(","));
  const { data, count, error } = await c;
  if (error && error.code !== "PGRST103") throw new Error("Não foi possível carregar os orçamentos.");
  const lista = (data ?? []) as unknown as ItemLista[], url = (m: Record<string, string>) => `/orcamentos?${new URLSearchParams(Object.entries({ q, s, ...m }).filter(([, v]) => v))}`;
  return (
    <>
      <AoVivo org={oficina.id} />
      <h1 className="font-titulo text-3xl font-bold">Orçamentos</h1>
      <form className="flex gap-2">{s && <input type="hidden" name="s" value={s} />}<input type="search" name="q" defaultValue={q} className="campo" placeholder="Cliente, placa ou número" aria-label="Buscar orçamento" /><button className="botao-claro min-h-12">Buscar</button></form>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0 lg:flex-wrap">
        {[["", "Todos"], ...Object.entries(STATUS).map(([k, v]) => [k, v.nome]), ["excluidos", "Excluídos"]].map(([k, n]) => <Link key={k} href={url({ s: k })} aria-current={s === k ? "true" : undefined} className={`aba ${s === k ? "aba-ativa" : ""}`}>{n}</Link>)}
      </div>
      <Pendentes org={oficina.id} />
      {lista.length ? <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{lista.map((o) => <ItemOrcamento key={o.id} o={o}>{o.deleted_at && <Formulario className="mt-3" claro acao={recuperarOrcamento} botao="Recuperar"><input type="hidden" name="id" value={o.id} /></Formulario>}</ItemOrcamento>)}</ul>
        : <div className="cartao space-y-3"><p>{q || s ? "Nenhum orçamento encontrado com esse filtro." : "Nenhum orçamento ainda."}</p>{!q && !s && <Link className="botao" href="/orcamentos/novo">Criar o primeiro</Link>}</div>}
      <div className="flex justify-between">{pagina > 1 ? <Link className="botao-claro" href={url({ p: String(pagina - 1) })}>Mais novos</Link> : <span />}{(count ?? 0) > pagina * POR_PAGINA && <Link className="botao-claro" href={url({ p: String(pagina + 1) })}>Mais antigos</Link>}</div>
    </>
  );
}
