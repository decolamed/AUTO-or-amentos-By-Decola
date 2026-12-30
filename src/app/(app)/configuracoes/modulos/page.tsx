import { redirect } from "next/navigation";
import { salvarModulos } from "@/app/acoes-orcamento";
import { Formulario } from "@/components/Formulario";
import { contexto } from "@/lib/contexto";
import { MODULOS } from "@/lib/orcamento";

export const metadata = { title: "Módulos adicionais" };
export default async function Modulos() {
  const { oficina, gerente } = await contexto();
  if (!gerente) redirect("/");
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Módulos adicionais</h1>
      <p className="text-apoio">Funilaria e pintura estão sempre ativas. Cada módulo ligado acrescenta serviços à lista dos orçamentos.</p>
      <section className="cartao"><Formulario acao={salvarModulos} botao="Salvar"><ul className="divide-y divide-linha">{Object.entries(MODULOS).map(([k, n]) => <li key={k}><label className="flex min-h-13 cursor-pointer items-center gap-3 font-medium"><input type="checkbox" name="modulo" value={k} defaultChecked={oficina.modules.includes(k)} className="size-5 accent-marca" />{n}</label></li>)}</ul></Formulario></section>
    </div>
  );
}
