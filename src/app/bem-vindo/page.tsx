import { Apresentacao } from "@/components/Apresentacao";
import { contexto, urlLogo } from "@/lib/contexto";

export const metadata = { title: "Bem-vindo" };
export default async function BemVindo({ searchParams }: { searchParams: Promise<{ rever?: string }> }) {
  const { usuario, oficina, gerente } = await contexto(), { rever } = await searchParams;
  return <Apresentacao nome={usuario.nome.split(" ")[0]} oficina={oficina.name} logo={urlLogo(oficina.logo_path)} gerente={gerente} rever={!!rever || usuario.apresentado} />;
}
