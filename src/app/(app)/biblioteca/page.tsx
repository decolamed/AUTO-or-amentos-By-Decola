import { alternarPeca, excluirVeiculo, salvarPeca, salvarVeiculo } from "@/app/acoes-orcamento";
import { Abas } from "@/components/Abas";
import { Campo, Formulario } from "@/components/Formulario";
import { MapaCategorias } from "@/components/MapaCategorias";
import { Miniatura, OpcoesDesenho } from "@/components/Miniatura";
import { contexto } from "@/lib/contexto";
import { categoriaDe } from "@/lib/orcamento";
import { CATEGORIAS, ehCategoria } from "@/lib/veiculos/tipos";

export const metadata = { title: "Veículos e peças" };
const opcoes = <OpcoesDesenho />;

export default async function Biblioteca() {
  const { supabase, oficina } = await contexto();
  const [v, p] = await Promise.all([
    supabase.from("vehicles_catalog").select("id, organization_id, brand, model, category, year_from, year_to").or(`organization_id.is.null,organization_id.eq.${oficina.id}`).order("brand").order("model"),
    supabase.from("custom_parts").select("id, name, vehicle_category, active").eq("organization_id", oficina.id).order("name")]);
  if (v.error || p.error) throw new Error("Não foi possível carregar a biblioteca.");
  const nossos = v.data.filter((x) => x.organization_id), marcas = [...new Set(v.data.filter((x) => !x.organization_id).map((x) => x.brand))];
  const campos = (x?: (typeof nossos)[number]) => <>{x && <input type="hidden" name="id" value={x.id} />}
    <div className="grid grid-cols-2 gap-4"><Campo rotulo="Marca" name="marca" defaultValue={x?.brand} required maxLength={40} /><Campo rotulo="Modelo" name="modelo" defaultValue={x?.model} required maxLength={60} />
      <Campo rotulo="Do ano (opcional)" name="de" type="number" min={1950} max={2100} defaultValue={x?.year_from ?? ""} /><Campo rotulo="Até o ano (opcional)" name="ate" type="number" min={1950} max={2100} defaultValue={x?.year_to ?? ""} /></div>
    <label className="block"><span className="rotulo">Desenho</span><select name="categoria" className="campo" defaultValue={x?.category}>{opcoes}</select></label></>;
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Veículos e peças</h1>
      <Abas abas={[
        { nome: "Veículos", conteudo: <>
          <section className="cartao"><details><summary className="titulo cursor-pointer">Novo veículo</summary><Formulario className="mt-4 space-y-4" acao={salvarVeiculo} botao="Adicionar">{campos()}</Formulario></details></section>
          {nossos.length > 0 && <section className="cartao"><h2 className="titulo mb-2">Cadastrados pela oficina</h2><ul className="divide-y divide-linha">{nossos.map((x) => <li key={x.id}><details><summary className="flex min-h-16 cursor-pointer items-center gap-4 py-2"><Miniatura categoria={categoriaDe(x.category)} className="h-12 w-24" /><span className="flex-1 font-semibold">{x.brand} {x.model}</span><span className="text-sm font-semibold text-marca-escura underline">Editar</span></summary>
            <div className="space-y-3 pb-4"><Formulario acao={salvarVeiculo} botao="Salvar">{campos(x)}</Formulario><Formulario claro acao={excluirVeiculo} botao="Remover" confirmar={{ titulo: `Remover ${x.brand} ${x.model}?`, texto: "Ele sai da biblioteca. Os orçamentos não mudam.", acao: "Remover veículo", perigo: true }}><input type="hidden" name="id" value={x.id} /></Formulario></div></details></li>)}</ul></section>}
          <section className="cartao"><h2 className="titulo mb-2">Já incluídos</h2><ul className="divide-y divide-linha">{marcas.map((m) => <li key={m} className="py-3"><h3 className="font-semibold">{m}</h3><p className="text-apoio">{v.data.filter((x) => !x.organization_id && x.brand === m).map((x) => x.model).join(", ")}</p></li>)}</ul></section></> },
        { nome: "Desenhos", conteudo: <section className="cartao"><MapaCategorias /></section> },
        { nome: "Peças da oficina", conteudo: <>
          <section className="cartao"><Formulario acao={salvarPeca} botao="Adicionar peça"><Campo rotulo="Nome da peça" name="nome" required maxLength={80} /><label className="block"><span className="rotulo">Aparece em</span><select name="categoria" className="campo"><option value="">Todos os veículos</option>{opcoes}</select></label></Formulario></section>
          {p.data.length ? <ul className="cartao divide-y divide-linha py-1">{p.data.map((x) => <li key={x.id} className="flex items-center justify-between gap-3 py-3"><span><span className={`block font-semibold ${x.active ? "" : "text-apoio line-through"}`}>{x.name}</span><span className="text-sm text-apoio">{ehCategoria(x.vehicle_category) ? CATEGORIAS[x.vehicle_category] : "Todos os veículos"}</span></span>
            <Formulario className="" claro acao={alternarPeca} botao={x.active ? "Desativar" : "Ativar"}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="ativo" value={x.active ? "nao" : "sim"} /></Formulario></li>)}</ul> : <p className="cartao text-apoio">As peças que já existem nos desenhos não precisam de cadastro. Adicione aqui só as que faltam.</p>}</> },
      ]} />
    </div>
  );
}
