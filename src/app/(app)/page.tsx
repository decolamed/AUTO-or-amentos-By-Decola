import Link from "next/link";
import { AoVivo } from "@/components/AoVivo";
import { Icone } from "@/components/Icone";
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
  const faltando = [!logo && "logo", !(oficina.phone || oficina.whatsapp) && "telefone", !oficina.address && "endereço"].filter(Boolean);
  return (
    <>
      <AoVivo org={oficina.id} />
      <section className="flex items-center justify-between gap-4 rounded-3xl bg-linear-to-br from-[#2a2d33] to-carvao p-5 text-white md:p-7">
        <div className="min-w-0"><h1 className="font-titulo text-3xl font-bold md:text-4xl">Olá, {usuario.nome.split(" ")[0]}!</h1><p className="truncate text-zinc-300">{oficina.name}</p></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt={`Logo da ${oficina.name}`} className="max-h-24 w-auto max-w-[50%] object-contain md:max-h-32" />}
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Link href="/orcamentos/novo" className="flex min-h-24 items-center gap-5 rounded-3xl bg-marca px-6 text-white shadow-lg shadow-red-900/20 transition-colors hover:bg-marca-escura">
            <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-white/18"><Icone nome="novo" grosso className="size-8" /></span>
            <span><span className="block font-titulo text-3xl font-bold leading-tight">Novo orçamento</span><span className="text-sm">Cliente, veículo, peças e valores</span></span></Link>
          <Pendentes org={oficina.id} />
          <section><div className="mb-3 flex items-center justify-between"><h2 className="titulo">Recentes</h2><Link href="/orcamentos" className="flex min-h-11 items-center font-semibold text-marca-escura underline">Ver todos</Link></div>
            {lista.length ? <ul className="grid gap-3">{lista.map((o) => <ItemOrcamento key={o.id} o={o} />)}</ul> : <p className="cartao text-apoio">Seus orçamentos vão aparecer aqui.</p>}</section>
        </div>
        <div className="order-first space-y-5 lg:order-none">
          {gerente && faltando.length > 0 && <Link href="/cadastro-guiado" className="flex items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><Icone nome="guia" className="size-7" /><span className="flex-1"><span className="block font-semibold">Complete o cadastro da oficina</span><span className="text-sm">Falta {faltando.join(", ")}.</span></span><Icone nome="seta" className="size-5" /></Link>}
          <ul className="grid grid-cols-3 gap-3 text-center">
            {([["Em serviço", n.execution, "/acompanhamento", "text-amber-800"], ["Aprovados", n.approved, "/orcamentos?s=approved", "text-green-800"], ["Aguardando", n.sent, "/orcamentos?s=sent", "text-sky-900"]] as const).map(([nome, v, href, cor]) => (
              <li key={nome}><Link href={href} className="cartao block px-1 py-4 transition-shadow hover:shadow-md"><span className={`block font-titulo text-4xl font-bold tabular-nums ${cor}`}>{v ?? 0}</span><span className="text-sm font-medium">{nome}</span></Link></li>))}
          </ul>
          {respostas.data.length > 0 && (
            <section className="cartao"><h2 className="titulo mb-2">Respostas dos clientes</h2>
              <ul className="divide-y divide-linha">{respostas.data.map((r) => {
                const b = r.budgets as unknown as { code: string; client_name: string }, ok = r.kind === "client_approved";
                return <li key={r.id}><Link href={`/orcamentos/${r.budget_id}`} className="block py-3"><strong>{b.client_name}</strong> <span className={ok ? "font-semibold text-green-800" : "font-semibold text-marca-escura"}>{ok ? "aprovou" : "recusou"}</span> {b.code}<span className="block text-sm text-apoio">{dataHoraBR(r.created_at)}</span></Link></li>;
              })}</ul></section>
          )}
        </div>
      </div>
    </>
  );
}
