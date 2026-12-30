import { Marca } from "./Marca";

/** Moldura escura das telas de acesso. */
export function Entrada({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-carvao px-5 py-10 text-white">
      <Marca grande />
      <section className="w-full max-w-sm rounded-2xl bg-white p-6 text-tinta">
        <h1 className="titulo mb-5">{titulo}</h1>
        {children}
      </section>
      <p className="text-sm text-zinc-300">by Decola</p>
    </main>
  );
}
