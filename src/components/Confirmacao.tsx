"use client";
import { useEffect, useRef, useState } from "react";
import { Icone, type NomeIcone } from "./Icone";

/** `acao` é o texto do botão que confirma. `perigo` marca o que apaga ou tira acesso. */
export type Pergunta = { titulo: string; texto?: string; acao: string; voltar?: string; perigo?: boolean; icone?: NomeIcone };
type Pedido = Pergunta & { responder: (sim: boolean) => void };
let abrir: ((p: Pedido) => void) | null = null;

/** Pergunta na tela do app, no lugar da caixa do navegador. Fechar sem escolher vale como "não". */
export const confirmar = (p: Pergunta) => new Promise<boolean>((responder) => (abrir ? abrir({ ...p, responder }) : responder(false)));

/** Fica uma vez só no layout e mostra as perguntas feitas por `confirmar`. */
export function Confirmacao() {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  useEffect(() => {
    abrir = (novo) => setPedido((atual) => { atual?.responder(false); return novo; });
    return () => { abrir = null; };
  }, []);
  return pedido && <Caixa pedido={pedido} responder={(sim) => { setPedido(null); pedido.responder(sim); }} />;
}

function Caixa({ pedido: p, responder }: { pedido: Pedido; responder: (sim: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null), nao = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); nao.current!.focus(); }, []);
  return (
    <dialog ref={ref} role="alertdialog" aria-labelledby="pergunta" aria-describedby={p.texto ? "pergunta-texto" : undefined}
      onCancel={(e) => { e.preventDefault(); responder(false); }} onClose={() => responder(false)} onClick={(e) => { if (e.target === e.currentTarget) responder(false); }}
      className="caixa-pergunta m-auto w-[calc(100%-2.5rem)] max-w-sm overflow-hidden rounded-3xl bg-white p-0 text-tinta shadow-2xl">
      <div className="p-6 text-center">
        <span className={`mx-auto mb-4 grid size-16 place-items-center rounded-full ${p.perigo ? "bg-red-50 text-marca" : "bg-fundo text-tinta"}`}><Icone nome={p.icone ?? (p.perigo ? "lixeira" : "ajuda")} className="size-8" /></span>
        <h2 id="pergunta" className="font-titulo text-2xl leading-tight font-bold wrap-anywhere">{p.titulo}</h2>
        {p.texto && <p id="pergunta-texto" className="mt-2 text-apoio">{p.texto}</p>}
        <div className="mt-6 grid gap-2.5">
          <button type="button" className="botao w-full" onClick={() => responder(true)}>{p.acao}</button>
          <button ref={nao} type="button" className="botao-claro min-h-13 w-full" onClick={() => responder(false)}>{p.voltar ?? "Voltar"}</button>
        </div>
      </div>
    </dialog>
  );
}
