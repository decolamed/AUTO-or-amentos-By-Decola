import { redirect } from "next/navigation";
import { salvarOficina } from "@/app/acoes";
import { salvarTextos } from "@/app/acoes-orcamento";
import { EnviarLogo } from "@/components/EnviarLogo";
import { Campo, Formulario } from "@/components/Formulario";
import { SeletorCor } from "@/components/SeletorCor";
import { contexto, urlLogo } from "@/lib/contexto";

export const metadata = { title: "Oficina" };

export default async function Configuracoes() {
  const { oficina: o, gerente } = await contexto();
  if (!gerente) redirect("/");
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Dados da oficina</h1>
      <p className="text-apoio">Essas informações vão aparecer nos orçamentos enviados aos clientes.</p>
      <section className="cartao"><h2 className="titulo mb-4">Logo</h2><EnviarLogo oficinaId={o.id} atual={urlLogo(o.logo_path)} /></section>
      <section className="cartao">
        <Formulario key={o.id} acao={salvarOficina} botao="Salvar">
          <Campo rotulo="Nome comercial" name="name" defaultValue={o.name} required minLength={2} maxLength={80} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Telefone" name="phone" type="tel" defaultValue={o.phone ?? ""} maxLength={30} />
            <Campo rotulo="WhatsApp" name="whatsapp" type="tel" defaultValue={o.whatsapp ?? ""} maxLength={30} />
          </div>
          <Campo rotulo="Endereço" name="address" defaultValue={o.address ?? ""} maxLength={240} />
          <Campo rotulo="E-mail" name="email" type="email" defaultValue={o.email ?? ""} maxLength={160} />
          <label className="block"><span className="rotulo">Informações adicionais</span>
            <textarea name="extra_info" className="campo py-3" rows={3} maxLength={600} defaultValue={o.extra_info ?? ""} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Prefixo dos orçamentos" name="budget_prefix" defaultValue={o.budget_prefix} required maxLength={6} pattern="[A-Za-z0-9]{1,6}" dica={`Exemplo: ${o.budget_prefix}-0001`} />
            
          </div>
          <div><span className="rotulo">Cor dos documentos</span><SeletorCor rotulo="Cor dos documentos" name="brand_color" inicial={o.brand_color} /></div>
        </Formulario>
      </section>
      <section className="cartao"><h2 className="titulo mb-4">Textos dos orçamentos</h2>
        <Formulario acao={salvarTextos} botao="Salvar textos">
          <label className="block"><span className="rotulo">Observação padrão</span><textarea name="notas" className="campo py-3" rows={3} maxLength={1000} defaultValue={o.default_notes ?? ""} /><span className="mt-1 block text-sm text-apoio">Já vem preenchida em cada novo orçamento.</span></label>
          <label className="block"><span className="rotulo">Mensagem do WhatsApp</span><textarea name="mensagem" className="campo py-3" rows={4} maxLength={500} defaultValue={o.share_message ?? ""} placeholder="Olá, {cliente}! Segue o orçamento {numero} da {oficina}: {link}" /><span className="mt-1 block text-sm text-apoio">Use {"{cliente}"}, {"{numero}"}, {"{oficina}"} e {"{link}"}. Em branco, usamos a mensagem padrão.</span></label>
        </Formulario>
      </section>
    </div>
  );
}
