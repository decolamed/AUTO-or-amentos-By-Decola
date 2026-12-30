"use client";
export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="cartao space-y-4">
        <h1 className="titulo">Não carregou</h1>
        <p>Confira sua internet e tente de novo.</p>
        <button className="botao" onClick={reset}>Tentar de novo</button>
      </div>
    </main>
  );
}
