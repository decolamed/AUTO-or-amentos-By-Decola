import Link from "next/link";
import { AoVivo } from "@/components/AoVivo";
import { ItemOrcamento } from "@/components/ItemOrcamento";
import { Pendentes } from "@/components/Pendentes";
import { contexto, urlLogo } from "@/lib/contexto";
import { CAMPOS_LISTA, type ItemLista } from "@/lib/dados";
import { dataHoraBR } from "@/lib/orcamento";

export default async function Inicio() {
  const { supabase, usuario, oficina, gerente } = await contexto(), logo = urlLogo(oficina.logo_path);
  const semana = new Date(Date.now() - 7 * 864e5).toISOString();
  const [recentes, contagem, respostas] = await Promise.all([
    supabase.from("budgets_view").select(CAMPOS_LISTA).eq("organization_id", oficina.id).is("deleted_at", null).order("updated_at", { ascending: false }).limit(5),
    supabase.rpc("budget_counts", { p_org: oficina.id }),
    supabase.from("budget_events").select("id, kind, created_at, budget_id, budgets!inner(code, client_name, deleted_at)").eq("organization_id", oficina.id).in("kind", ["client_approved", "client_declined"]).is("budgets.deleted_at", null).gt("created_at", semana).order("created_at", { ascending: false }).limit(4),
  ]);
  if (recentes.error || contagem.error || respostas.error) throw new Error("Não foi possível carregar o início.");
  const n = Object.fromEntries((contagem.data as { status: string; total: number }[]).map((c) => [c.status, c.total]));
  const lista = recentes.data as unknown as ItemLista[];
  return (
    <>
      <AoVivo org={oficina.id} />
      <section className="flex flex-col items-center gap-4 rounded-2xl bg-grafite p-5 text-white sm:flex-row sm:justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt={`Logo da ${oficina.name}`} className="max-h-28 max-w-full object-contain sm:order-2 sm:max-w-60" />}
        <div className="text-center sm:text-left"><h1 className="font-titulo text-3xl font-bold">Olá, {usuario.nome.split(" ")[0]}!</h1><p className="text-zinc-300">{oficina.name}</p></div>
      </section>
      <Link href="/orcamentos/novo" className="flex min-h-24 items-center gap-5 rounded-2xl bg-marca px-6 text-white hover:bg-marca-escura">
        <svg viewBox="0 0 24 24" className="size-10 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M12 4v16M4 12h16" /></svg>
        <span><span className="block font-titulo text-3xl font-bold leading-tight">Novo orçamento</span><span className="text-sm">Cliente, veículo, peças e valores</span></span></Link>
      <Pendentes org={oficina.id} />
      {respostas.data.length > 0 && (
        <section className="cartao"><h2 className="titulo mb-2">Respostas dos clientes</h2>
          <ul className="divide-y divide-linha">{respostas.data.map((r) => {
            const b = r.budgets as unknown as { code: string; client_name: string }, ok = r.kind === "client_approved";
            return <li key={r.id}><Link href={`/orcamentos/${r.budget_id}`} className="flex min-h-14 items-center justify-between gap-3 py-2"><span><strong>{b.client_name}</strong> <span className={ok ? "font-semibold text-green-800" : "font-semibold text-marca-escura"}>{ok ? "aprovou" : "recusou"}</span> {b.code}</span><span className="whitespace-nowrap text-sm text-apoio">{dataHoraBR(r.created_at)}</span></Link></li>;
          })}</ul></section>
      )}
      <ul className="grid grid-cols-3 gap-3 text-center">
        {([["Em serviço", n.execution, "/acompanhamento", "text-amber-800"], ["Aprovados", n.approved, "/orcamentos?s=approved", "text-green-800"], ["Aguardando", n.sent, "/orcamentos?s=sent", "text-sky-900"]] as const).map(([nome, v, href, cor]) => (
          <li key={nome}><Link href={href} className="cartao block px-2 py-4"><span className={`block font-titulo text-3xl font-bold tabular-nums ${cor}`}>{v ?? 0}</span><span className="text-sm font-medium">{nome}</span></Link></li>))}
      </ul>
      <section><div className="mb-3 flex items-center justify-between"><h2 className="titulo">Recentes</h2><Link href="/orcamentos" className="flex min-h-11 items-center font-semibold text-marca-escura underline">Ver todos</Link></div>
        {lista.length ? <ul className="space-y-3">{lista.map((o) => <ItemOrcamento key={o.id} o={o} />)}</ul> : <p className="cartao text-apoio">Seus orçamentos vão aparecer aqui.</p>}</section>
      {gerente && !oficina.address && <Link href="/configuracoes" className="cartao flex items-center justify-between gap-3 font-semibold">Complete o endereço da oficina para sair nos orçamentos<span aria-hidden>→</span></Link>}
    </>
  );
}
