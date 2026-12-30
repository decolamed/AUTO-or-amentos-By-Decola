import { notFound, redirect } from "next/navigation";
import { Editor } from "@/components/Editor";
import { contexto } from "@/lib/contexto";
import { abrirOrcamento, catalogo, paraEditor } from "@/lib/dados";

export const metadata = { title: "Editar orçamento" };
export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, c = await contexto(), [a, cat] = await Promise.all([abrirOrcamento(c, id), catalogo(c)]);
  if (!a) notFound();
  if (a.b.deleted_at) redirect("/orcamentos?s=excluidos");
  return <Editor key={id} id={id} org={c.oficina.id} inicial={paraEditor(a)} version={a.b.version} code={a.b.code} fotos={a.fotos} catalogo={cat} />;
}
