"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { responderOrcamento } from "@/app/acoes-orcamento";

export function Responder({ token, versao }: { token: string; versao: number }) {
  const router = useRouter(), [escolha, setEscolha] = useState<boolean | null>(null), [enviando, setEnviando] = useState(false), [erro, setErro] = useState("");
  async function confirmar() {
    setEnviando(true); setErro("");
    const r = await responderOrcamento(token, escolha!, versao).catch(() => ({ erro: "Sem conexão. Tente de novo." }));
    setEnviando(false);
    if (r?.erro) setErro(r.erro); else router.refresh();
  }
  return (
    <section className="cartao space-y-4">
      <h2 className="titulo">Sua resposta</h2>
      {escolha === null ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" className="botao bg-green-700 hover:bg-green-800" onClick={() => setEscolha(true)}>Aprovar orçamento</button>
          <button type="button" className="botao-claro min-h-12" onClick={() => setEscolha(false)}>Recusar orçamento</button>
        </div>
      ) : (
        <div className="space-y-3">
          <p>{escolha ? "Você confirma a aprovação dos serviços e do valor total?" : "Você confirma que não quer seguir com este orçamento?"}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={`botao ${escolha ? "bg-green-700 hover:bg-green-800" : ""}`} disabled={enviando} onClick={confirmar}>{enviando ? "Enviando…" : escolha ? "Sim, aprovar" : "Sim, recusar"}</button>
            <button type="button" className="botao-claro min-h-12" disabled={enviando} onClick={() => setEscolha(null)}>Voltar</button>
          </div>
        </div>
      )}
      <p aria-live="polite" className="text-sm font-medium text-marca-escura empty:hidden">{erro}</p>
    </section>
  );
}
