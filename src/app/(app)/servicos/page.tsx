import { alternarServico, salvarServico } from "@/app/acoes-orcamento";
import { Campo, Formulario } from "@/components/Formulario";
import { Cor } from "@/components/Partes";
import { contexto } from "@/lib/contexto";
import { MODULOS, SEM_CATEGORIA } from "@/lib/orcamento";

export const metadata = { title: "Serviços" };
export default async function Servicos() {
  const { supabase, oficina } = await contexto();
  const [s, c] = await Promise.all([
    supabase.from("services_catalog").select("id, name, description, category_id, module, active").eq("organization_id", oficina.id).order("name"),
    supabase.from("service_categories").select("id, name, color, active").eq("organization_id", oficina.id).order("position")]);
  if (s.error || c.error) throw new Error("Não foi possível carregar os serviços.");
  const cat = new Map(c.data.map((x) => [x.id, x])), lista = s.data.filter((x) => !x.module || oficina.modules.includes(x.module));
  const campos = (x?: (typeof lista)[number]) => <>
    {x && <input type="hidden" name="id" value={x.id} />}
    <Campo rotulo="Nome" name="nome" defaultValue={x?.name} required maxLength={80} />
    <label className="block"><span className="rotulo">Categoria</span><select name="categoria" className="campo" defaultValue={x ? x.category_id ?? "" : c.data[0]?.id}><option value="">Sem categoria</option>{c.data.filter((k) => k.active || k.id === x?.category_id).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
    <Campo rotulo="Descrição padrão (opcional)" name="descricao" defaultValue={x?.description ?? ""} maxLength={300} /></>;
  const linha = (x: (typeof lista)[number]) => {
    const k = cat.get(x.category_id ?? "") ?? SEM_CATEGORIA;
    return (
      <li key={x.id}><details><summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-2"><span><span className="block font-semibold">{x.name}</span><span className="flex items-center gap-1.5 text-sm text-apoio"><Cor cor={k.color} />{[k.name, x.module && MODULOS[x.module]].filter(Boolean).join(", ")}</span></span><span className="text-sm font-semibold text-marca-escura underline">Editar</span></summary>
        <div className="space-y-3 pb-4"><Formulario acao={salvarServico} botao="Salvar">{campos(x)}</Formulario>
          <Formulario claro acao={alternarServico} botao={x.active ? "Desativar" : "Ativar"}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="ativo" value={x.active ? "nao" : "sim"} /></Formulario></div></details></li>);
  };
  const inativos = lista.filter((x) => !x.active);
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Serviços</h1>
      <p className="text-apoio">O valor é informado em cada orçamento. Serviços criados durante um orçamento também entram aqui.</p>
      <section className="cartao"><details><summary className="titulo cursor-pointer">Novo serviço</summary><Formulario className="mt-4 space-y-4" acao={salvarServico} botao="Adicionar">{campos()}</Formulario></details></section>
      <ul className="cartao divide-y divide-linha py-1">{lista.filter((x) => x.active).map(linha)}</ul>
      {inativos.length > 0 && <section className="cartao"><details><summary className="cursor-pointer font-semibold">Desativados ({inativos.length})</summary><ul className="divide-y divide-linha">{inativos.map(linha)}</ul></details></section>}
    </div>
  );
}
