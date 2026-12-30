import { NovoOrcamento } from "@/components/NovoOrcamento";
import { contexto } from "@/lib/contexto";
import { catalogo } from "@/lib/dados";

export const metadata = { title: "Novo orçamento" };
export default async function Novo() {
  const c = await contexto();
  return <NovoOrcamento org={c.oficina.id} catalogo={await catalogo(c)} notas={c.oficina.default_notes ?? ""} />;
}
