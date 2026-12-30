"use client";
import { useState } from "react";
import { cancelarLink, criarLink } from "@/app/acoes-orcamento";
import { linkWhats, mensagemEnvio, type Documento } from "@/lib/orcamento";
import { Dialogo } from "./Dialogo";
import { Documentos } from "./Documentos";
import { Formulario } from "./Formulario";

export function Compartilhar({ id, token, doc, logo, modelo }: { id: string; token: string | null; doc: Documento; logo: string | null; modelo: string | null }) {
  const [aberto, setAberto] = useState(false), [copiado, setCopiado] = useState(false);
  const { orcamento: o, oficina } = doc, link = token && typeof window !== "undefined" ? `${window.location.origin}/orcamento/${token}` : "";
  const mensagem = mensagemEnvio(modelo, { cliente: o.client_name, numero: o.code, oficina: oficina.name, link });
  return (
    <>
      <button type="button" className="botao" onClick={() => setAberto(true)}>Compartilhar</button>
      {aberto && (
        <Dialogo titulo="Compartilhar orçamento" aoFechar={() => { setAberto(false); setCopiado(false); }}>
          <section className="space-y-3">
            <h3 className="font-semibold">Link do cliente</h3>
            {token ? (
              <>
                <p className="text-sm">O cliente vê o orçamento e pode aprovar ou recusar, sem criar conta. O link mostra sempre a versão atual.</p>
                <input className="campo text-sm" readOnly value={link} aria-label="Link do cliente" onFocus={(e) => e.target.select()} />
                <a className="botao w-full bg-green-700 hover:bg-green-800" target="_blank" rel="noopener noreferrer" href={linkWhats(o.client_phone, mensagem)}>Enviar no WhatsApp</a>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="botao-claro" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiado(true); } catch { setCopiado(false); } }}>{copiado ? "Copiado" : "Copiar link"}</button>
                  <a className="botao-claro" href={link} target="_blank" rel="noopener noreferrer">Ver como cliente</a>
                  <Formulario className="contents" claro acao={cancelarLink} botao="Cancelar link" confirmar={{ titulo: "Cancelar o link?", texto: "O cliente perde o acesso ao orçamento por este link.", acao: "Cancelar link", perigo: true }}><input type="hidden" name="id" value={id} /></Formulario>
                </div>
              </>
            ) : (
              <><p className="text-sm">{o.status === "draft" ? "Ao criar o link, o orçamento passa para Enviado." : "Crie um novo link para o cliente ver e responder."}</p>
                <Formulario acao={criarLink} botao="Criar link do cliente"><input type="hidden" name="id" value={id} /></Formulario></>
            )}
          </section>
          <section className="mt-6 border-t border-linha pt-5"><h3 className="mb-3 font-semibold">PDF ou imagem</h3><Documentos doc={doc} logo={logo} /></section>
        </Dialogo>
      )}
    </>
  );
}
