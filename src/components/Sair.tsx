"use client";
import { sair } from "@/app/acoes";

/** Ao sair, limpa também as telas guardadas para uso sem internet. */
export function Sair() {
  return <form action={sair} onSubmit={() => navigator.serviceWorker?.controller?.postMessage("limpar")}><button className="botao-claro w-full">Sair</button></form>;
}
