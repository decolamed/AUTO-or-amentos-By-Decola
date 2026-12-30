"use client";
import { useState } from "react";

export function Abas({ abas }: { abas: { nome: string; conteudo: React.ReactNode }[] }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0" role="tablist">{abas.map((a, n) => <button key={a.nome} type="button" role="tab" aria-selected={i === n} className={`aba ${i === n ? "aba-ativa" : ""}`} onClick={() => setI(n)}>{a.nome}</button>)}</div>
      {abas.map((a, n) => <div key={a.nome} role="tabpanel" hidden={i !== n} className="space-y-5">{a.conteudo}</div>)}
    </>
  );
}
