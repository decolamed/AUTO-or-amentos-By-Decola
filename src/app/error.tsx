"use client";
import { useEffect, useState } from "react";

/** O erro mais comum é a tela aberta ser de uma versão antiga: recarrega uma vez antes de mostrar o aviso. */
export default function Erro() {
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    try {
      const antes = Number(sessionStorage.getItem("ao-erro") ?? 0);
      if (navigator.onLine && Date.now() - antes > 30_000) { sessionStorage.setItem("ao-erro", String(Date.now())); location.reload(); return; }
    } catch { /* sem armazenamento, mostra o aviso */ }
    setMostrar(true);
  }, []);
  if (!mostrar) return <main className="grid min-h-dvh place-items-center p-6"><p role="status" className="text-apoio">Atualizando…</p></main>;
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="cartao space-y-4">
        <h1 className="titulo">Não carregou</h1>
        <p>Confira sua internet e tente de novo. Se continuar, feche o app e abra outra vez.</p>
        <button type="button" className="botao" onClick={() => location.reload()}>Tentar de novo</button>
      </div>
    </main>
  );
}
