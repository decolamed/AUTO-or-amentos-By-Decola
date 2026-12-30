import Link from "next/link";
import type { ItemLista } from "@/lib/dados";
import { centavos, dataBR, EXECUCAO, reais, type Execucao } from "@/lib/orcamento";
import { Etiqueta } from "./Partes";

export function ItemOrcamento({ o, children }: { o: ItemLista; children?: React.ReactNode }) {
  const corpo = (
    <>
      <div className="flex items-center justify-between gap-3"><span className="font-titulo text-xl font-bold">{o.code}</span><Etiqueta status={o.status} /></div>
      <div className="mt-1 flex items-end justify-between gap-3">
        <div className="min-w-0"><p className="truncate font-medium">{o.client_name || "Cliente não informado"}</p><p className="truncate text-sm text-apoio">{[[o.brand, o.model].filter(Boolean).join(" "), o.plate].filter(Boolean).join(", ") || "Veículo não informado"}</p>
          {o.execution && <p className="text-sm font-medium">{EXECUCAO[o.execution as Execucao]}</p>}</div>
        <div className="shrink-0 text-right"><p className="text-sm text-apoio">{dataBR(o.updated_at)}</p><p className="font-semibold tabular-nums">{reais(centavos(o.total))}</p></div>
      </div>
    </>
  );
  return <li className="cartao p-4">{o.deleted_at ? corpo : <Link href={`/orcamentos/${o.id}`} className="block">{corpo}</Link>}{children}</li>;
}
