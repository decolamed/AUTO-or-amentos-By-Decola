import { STATUS, type CategoriaServico, type Status } from "@/lib/orcamento";

export const Etiqueta = ({ status }: { status: Status }) => <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${STATUS[status].classe}`}>{STATUS[status].nome}</span>;
export const Cor = ({ cor }: { cor: string }) => <span aria-hidden className="inline-block size-3.5 shrink-0 rounded-[4px] border border-black/60" style={{ backgroundColor: cor }} />;
export function Legenda({ itens }: { itens: CategoriaServico[] }) {
  if (!itens.length) return null;
  return <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legenda">{itens.map((c) => <li key={c.id || "sem"} className="flex items-center gap-2 text-sm"><Cor cor={c.color} />{c.name}</li>)}</ul>;
}
