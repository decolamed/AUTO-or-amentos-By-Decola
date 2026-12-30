import { Marca } from "@/components/Marca";
import { Navegacao } from "@/components/Navegacao";
import { Sincronizador } from "@/components/Sincronizador";
import { contexto } from "@/lib/contexto";

export default async function Moldura({ children }: { children: React.ReactNode }) {
  const { oficina } = await contexto();
  return (
    <>
      <header className="bg-carvao px-5 py-4 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4"><Marca /><p className="truncate text-sm text-zinc-300">{oficina.name}</p></div>
      </header>
      <Sincronizador org={oficina.id} />
      <Navegacao />
      <main className="mx-auto max-w-3xl space-y-5 px-5 pb-28 pt-6 md:pb-10">{children}</main>
    </>
  );
}
