import { atualizarExecucao } from "@/app/acoes-orcamento";
import { AoVivo } from "@/components/AoVivo";
import { Formulario } from "@/components/Formulario";
import { ItemOrcamento } from "@/components/ItemOrcamento";
import { contexto } from "@/lib/contexto";
import { CAMPOS_LISTA, type ItemLista } from "@/lib/dados";

export const metadata = { title: "Acompanhamento" };
const GRUPOS = [["in_progress", "Em andamento", "done", "Concluir"], ["waiting", "Aguardando início", "in_progress", "Começar"], [null, "Aprovados sem acompanhamento", "waiting", "Acompanhar"], ["done", "Concluídos", null, ""]] as const;

export default async function Acompanhamento() {
  const { supabase, oficina } = await contexto();
  const { data, error } = await supabase.from("budgets_view").select(CAMPOS_LISTA).eq("organization_id", oficina.id).is("deleted_at", null).or("execution.not.is.null,status.eq.approved").order("updated_at", { ascending: false }).limit(200);
  if (error) throw new Error("Não foi possível carregar o acompanhamento.");
  const lista = data as unknown as ItemLista[];
  return (
    <>
      <AoVivo org={oficina.id} />
      <h1 className="font-titulo text-3xl font-bold">Serviços em andamento</h1>
      {!lista.length && <p className="cartao">Quando um orçamento for aprovado, ele aparece aqui.</p>}
      {GRUPOS.map(([k, nome, proximo, botao]) => {
        const l = lista.filter((o) => o.execution === k).slice(0, k === "done" ? 20 : 200);
        return l.length ? <section key={nome}><h2 className="titulo mb-3">{nome} ({l.length})</h2><ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{l.map((o) => <ItemOrcamento key={o.id} o={o}>{proximo && <Formulario className="mt-3" claro acao={atualizarExecucao} botao={botao}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={proximo} /></Formulario>}</ItemOrcamento>)}</ul></section> : null;
      })}
    </>
  );
}
