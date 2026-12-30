import Link from "next/link";
import { notFound } from "next/navigation";
import { atualizarExecucao, excluirOrcamento, mudarStatus, recuperarOrcamento } from "@/app/acoes-orcamento";
import { Abas } from "@/components/Abas";
import { AoVivo } from "@/components/AoVivo";
import { Compartilhar } from "@/components/Compartilhar";
import { Formulario } from "@/components/Formulario";
import { FotosOrcamento } from "@/components/FotosOrcamento";
import { Etiqueta } from "@/components/Partes";
import { VisaoOrcamento } from "@/components/VisaoOrcamento";
import { contexto, urlLogo } from "@/lib/contexto";
import { abrirOrcamento, paraDocumento } from "@/lib/dados";
import { dataHoraBR, EXECUCAO, STATUS, type Execucao, type Status } from "@/lib/orcamento";

export const metadata = { title: "Orçamento" };
const EVENTOS: Record<string, string> = {
  created: "criou o orçamento", edited: "alterou o orçamento", status: "mudou o status para", deleted: "excluiu o orçamento", restored: "recuperou o orçamento",
  shared: "compartilhou com o cliente", unshared: "cancelou o link do cliente", reopened: "fez o orçamento voltar para Enviado:", execution: "mudou o andamento para",
};

export default async function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, c = await contexto(), { supabase, oficina } = c, a = await abrirOrcamento(c, id);
  if (!a) notFound();
  const [cats, link, eventos, andamento] = await Promise.all([
    supabase.from("service_categories").select("id, name, color").eq("organization_id", oficina.id).order("position"),
    supabase.from("public_budget_tokens").select("token").eq("budget_id", id).maybeSingle(),
    supabase.from("budget_events").select("id, kind, detail, created_at, profiles(full_name)").eq("budget_id", id).order("created_at", { ascending: false }).limit(100),
    supabase.from("execution_updates").select("id, status, note, created_at, profiles(full_name)").eq("budget_id", id).order("created_at", { ascending: false }).limit(100),
  ]);
  if (cats.error || link.error || eventos.error || andamento.error) throw new Error("Não foi possível carregar o orçamento.");
  const { b } = a, doc = paraDocumento(a, oficina, cats.data), nome = (p: unknown) => (p as { full_name: string } | null)?.full_name || "Pessoa que saiu da equipe";
  const detalhe = (e: { kind: string; detail: string }) => (e.kind === "status" ? STATUS[e.detail as Status]?.nome : e.kind === "execution" ? EXECUCAO[e.detail as Execucao] : e.detail);
  if (b.deleted_at) return <div className="cartao space-y-3"><h1 className="titulo">{b.code} foi excluído</h1><p>Você pode recuperar este orçamento quando quiser.</p><Formulario acao={recuperarOrcamento} botao="Recuperar"><input type="hidden" name="id" value={id} /></Formulario></div>;
  return (
    <>
      <AoVivo org={oficina.id} />
      <div className="flex items-center justify-between gap-3"><h1 className="font-titulo text-3xl font-bold">{b.code}</h1><Etiqueta status={b.status as Status} /></div>
      <div className="grid grid-cols-2 gap-3"><Link className="botao-claro min-h-12 text-base" href={`/orcamentos/${id}/editar`}>Editar</Link><Compartilhar id={id} token={link.data?.token ?? null} doc={doc} logo={urlLogo(oficina.logo_path)} modelo={oficina.share_message} /></div>
      <Abas abas={[
        { nome: "Resumo", conteudo: <>
          <VisaoOrcamento doc={doc} semFotos />
          <section className="cartao"><h2 className="titulo mb-3">Status</h2><Formulario key={b.status} acao={mudarStatus} botao="Atualizar status" claro><input type="hidden" name="id" value={id} /><select name="status" className="campo" aria-label="Status" defaultValue={b.status}>{Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.nome}</option>)}</select></Formulario></section>
          <Formulario claro acao={excluirOrcamento} botao="Excluir orçamento" confirmar={{ titulo: `Excluir ${b.code}?`, texto: "Você pode recuperar depois em Orçamentos, Excluídos.", acao: "Excluir orçamento", perigo: true }}><input type="hidden" name="id" value={id} /></Formulario></> },
        { nome: `Fotos (${a.fotos.length})`, conteudo: <section className="cartao"><FotosOrcamento id={id} org={oficina.id} fotos={a.fotos} pecas={a.pecas} /></section> },
        { nome: "Andamento", conteudo: b.status === "approved" || b.execution ? (
          <section className="cartao space-y-5"><Formulario key={b.execution ?? ""} acao={atualizarExecucao} botao="Atualizar andamento"><input type="hidden" name="id" value={id} />
            <label className="block"><span className="rotulo">Situação do serviço</span><select name="status" className="campo" defaultValue={b.execution ?? "waiting"}>{Object.entries(EXECUCAO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="block"><span className="rotulo">Observação (opcional)</span><textarea name="nota" className="campo py-3" rows={3} maxLength={1000} /></label></Formulario>
            {andamento.data.length > 0 && <ul className="divide-y divide-linha">{andamento.data.map((e) => <li key={e.id} className="py-3"><p className="font-semibold">{EXECUCAO[e.status as Execucao]}</p>{e.note && <p className="whitespace-pre-line">{e.note}</p>}<p className="text-sm text-apoio">{nome(e.profiles)}, {dataHoraBR(e.created_at)}</p></li>)}</ul>}</section>
        ) : <p className="cartao">O acompanhamento fica disponível depois que o orçamento é aprovado. Ele é opcional.</p> },
        { nome: "Histórico", conteudo: <section className="cartao"><ul className="divide-y divide-linha">{eventos.data.map((e) => <li key={e.id} className="py-3 first:pt-0 last:pb-0"><p>{e.kind === "client_approved" ? <strong>O cliente aprovou pelo link</strong> : e.kind === "client_declined" ? <strong>O cliente recusou pelo link</strong> : <><strong>{nome(e.profiles)}</strong> {EVENTOS[e.kind] ?? e.kind} {detalhe(e)}</>}</p><p className="text-sm text-apoio">{dataHoraBR(e.created_at)}</p></li>)}</ul></section> },
      ]} />
    </>
  );
}
