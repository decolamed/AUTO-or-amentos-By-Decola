import { redirect } from "next/navigation";
import { Marca } from "@/components/Marca";
import { BarraInferior, MenuLateral } from "@/components/Navegacao";
import { Sincronizador } from "@/components/Sincronizador";
import { contexto, NOME_PAPEL } from "@/lib/contexto";

export default async function Moldura({ children }: { children: React.ReactNode }) {
  const { oficina, usuario, gerente, papel } = await contexto();
  if (!usuario.apresentado) redirect("/bem-vindo");
  return (
    <div className="md:flex">
      <MenuLateral gerente={gerente} oficina={oficina.name} nome={usuario.nome} papel={NOME_PAPEL[papel]} />
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-4 bg-carvao px-5 pb-9 pt-4 text-white md:hidden"><Marca /><p className="truncate text-sm text-zinc-300">{oficina.name}</p></header>
        <div className="relative -mt-5 min-h-[calc(100dvh-4.5rem)] rounded-t-3xl bg-fundo md:mt-0 md:min-h-dvh md:rounded-none">
          <Sincronizador org={oficina.id} />
          <main className="mx-auto max-w-6xl space-y-5 px-5 pb-32 pt-6 md:px-8 md:pb-12 md:pt-8">{children}</main>
        </div>
      </div>
      <BarraInferior />
    </div>
  );
}
