import type { Metadata } from "next";
import { cache } from "react";
import { Documentos } from "@/components/Documentos";
import { Etiqueta } from "@/components/Partes";
import { Responder } from "@/components/Responder";
import { VisaoOrcamento } from "@/components/VisaoOrcamento";
import { urlLogo } from "@/lib/contexto";
import { dataHoraBR, LINK_CLIENTE, linkWhats, type Documento } from "@/lib/orcamento";
import { supabaseServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ token: string }> };

const buscar = cache(async (token: string) => {
  if (!LINK_CLIENTE.test(token)) return null;
  const { data, error } = await (await supabaseServidor()).rpc("public_budget", { p_token: token });
  if (error) throw new Error("Não foi possível abrir o orçamento.");
  return data as Documento | null;
});

/** Prévia que aparece no WhatsApp: só oficina e número, sem dados do cliente. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await buscar((await params).token);
  if (!doc) return { title: "Orçamento" };
  const titulo = `Orçamento ${doc.orcamento.code} | ${doc.oficina.name}`, description = "Toque para ver os serviços, os valores e responder.", logo = urlLogo(doc.oficina.logo_path);
  return { title: { absolute: titulo }, description, openGraph: { title: titulo, description, siteName: doc.oficina.name, locale: "pt_BR", type: "website", ...(logo ? { images: [{ url: logo }] } : {}) } };
}

export default async function Portal({ params }: Props) {
  const { token } = await params;
  let doc = await buscar(token);
  if (!doc) return <main className="mx-auto max-w-md p-6"><div className="cartao"><h1 className="titulo">Link indisponível</h1><p className="mt-2">Este orçamento não está mais disponível por aqui. Peça um novo link à oficina.</p></div></main>;
  doc = { ...doc, fotos: doc.fotos.map((f) => ({ ...f, url: `/orcamento/${token}/foto/${f.id}` })) };
  const { oficina: of, orcamento: o } = doc, logo = urlLogo(of.logo_path), zap = of.whatsapp || of.phone;
  return (
    <>
      <header className="bg-carvao px-5 py-6 text-white">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo && <img src={logo} alt="" className="max-h-32 max-w-full object-contain" />}
          <p className="font-titulo text-2xl font-bold">{of.name}</p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-5 py-6 md:px-8">
        <div className="flex items-center justify-between gap-3"><h1 className="font-titulo text-3xl font-bold">Orçamento {o.code}</h1><Etiqueta status={o.status} /></div>
        <VisaoOrcamento doc={doc} />
        <div className="grid items-start gap-5 lg:grid-cols-3">
        {o.status === "sent" ? <Responder token={token} versao={o.version} /> : (
          <section className="cartao"><h2 className="titulo">{o.status === "approved" ? "Orçamento aprovado" : o.status === "declined" ? "Orçamento recusado" : o.status === "expired" ? "Orçamento vencido" : "Em preparação"}</h2>
            <p className="mt-1">{o.answered_at ? `Resposta registrada em ${dataHoraBR(o.answered_at)}. ` : ""}Para mudar algo, fale com a oficina.</p></section>
        )}
        <section className="cartao"><h2 className="titulo mb-3">Guardar uma cópia</h2><Documentos doc={doc} logo={logo} /></section>
        <section className="cartao space-y-1">
          <h2 className="titulo mb-2">Contato da oficina</h2>
          {of.phone && <p>Telefone: {of.phone}</p>}{of.whatsapp && <p>WhatsApp: {of.whatsapp}</p>}{of.email && <p>E-mail: {of.email}</p>}{of.address && <p>{of.address}</p>}
          {of.extra_info && <p className="whitespace-pre-line">{of.extra_info}</p>}
          {zap && <a className="botao-claro mt-3" target="_blank" rel="noopener noreferrer" href={linkWhats(zap, `Olá! Tenho uma dúvida sobre o orçamento ${o.code}.`)}>Falar no WhatsApp</a>}
        </section>
        </div>
        <p className="text-center text-sm text-apoio">Auto Orçamentos by Decola</p>
      </main>
    </>
  );
}
