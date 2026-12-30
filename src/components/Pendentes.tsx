"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { pendentes, type Rascunho } from "@/lib/rascunhos";

export function Pendentes({ org }: { org: string }) {
  const [lista, setLista] = useState<Rascunho[]>([]);
  useEffect(() => { const ver = () => setLista(pendentes(org)); ver(); const i = setInterval(ver, 3000); return () => clearInterval(i); }, [org]);
  if (!lista.length) return null;
  return (
    <section className="aviso"><h2 className="mb-1 font-semibold">Ainda não enviados</h2>
      <ul>{lista.map((r) => <li key={r.id}><Link className="flex min-h-11 items-center justify-between gap-3 font-medium underline" href={r.version ? `/orcamentos/${r.id}/editar` : `/orcamentos/novo?r=${r.id}`}>{r.code || "Novo"}: {r.dados.client_name || "sem nome"}<span>{r.conflito ? "Precisa da sua decisão" : "Continuar"}</span></Link></li>)}</ul></section>
  );
}
