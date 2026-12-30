import { redirect } from "next/navigation";
import { alternarCategoria, salvarCategoria } from "@/app/acoes-orcamento";
import { Campo, Formulario } from "@/components/Formulario";
import { Cor } from "@/components/Partes";
import { SeletorCor } from "@/components/SeletorCor";
import { contexto } from "@/lib/contexto";

export const metadata = { title: "Cores dos serviços" };
export default async function Cores() {
  const { supabase, oficina, gerente } = await contexto();
  if (!gerente) redirect("/");
  const { data, error } = await supabase.from("service_categories").select("id, name, color, description, active").eq("organization_id", oficina.id).order("position");
  if (error) throw new Error("Não foi possível carregar as cores.");
  const campos = (x?: (typeof data)[number]) => <>{x && <input type="hidden" name="id" value={x.id} />}
    <Campo rotulo="Nome" name="nome" defaultValue={x?.name} required maxLength={40} placeholder="Ex.: Polimento" /><div><span className="rotulo">Cor</span><SeletorCor rotulo="Cor da categoria" name="cor" inicial={x?.color ?? "#15803D"} /></div>
    <Campo rotulo="Para que serve (opcional)" name="descricao" defaultValue={x?.description ?? ""} maxLength={160} /></>;
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Cores dos serviços</h1>
      <p className="text-apoio">Mudar uma cor atualiza também os orçamentos já feitos.</p>
      <section className="cartao"><details><summary className="titulo cursor-pointer">Nova cor</summary><Formulario className="mt-4 space-y-4" acao={salvarCategoria} botao="Adicionar">{campos()}</Formulario></details></section>
      <ul className="cartao divide-y divide-linha py-1">{data.map((x) => <li key={x.id}><details><summary className="flex min-h-14 cursor-pointer items-center gap-3 py-2"><Cor cor={x.color} /><span className="flex-1"><span className={`block font-semibold ${x.active ? "" : "text-apoio"}`}>{x.name}{!x.active && " (desativada)"}</span>{x.description && <span className="text-sm text-apoio">{x.description}</span>}</span><span className="text-sm font-semibold text-marca-escura underline">Editar</span></summary>
        <div className="space-y-3 pb-4"><Formulario acao={salvarCategoria} botao="Salvar">{campos(x)}</Formulario><Formulario claro acao={alternarCategoria} botao={x.active ? "Desativar" : "Ativar"}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="ativo" value={x.active ? "nao" : "sim"} /></Formulario></div></details></li>)}</ul>
    </div>
  );
}
