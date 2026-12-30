import Link from "next/link";
export default function NaoEncontrada() {
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="cartao space-y-4">
        <h1 className="titulo">Página não encontrada</h1>
        <Link className="botao" href="/">Voltar ao início</Link>
      </div>
    </main>
  );
}
