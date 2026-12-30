"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Fotos, type Foto } from "./Fotos";

export function FotosOrcamento({ id, org, fotos, pecas }: { id: string; org: string; fotos: Foto[]; pecas: { key: string; name: string }[] }) {
  const router = useRouter(), [lista, setLista] = useState(fotos), [peca, setPeca] = useState("");
  useEffect(() => setLista(fotos), [fotos]);
  return (
    <div className="space-y-4">
      <label className="block"><span className="rotulo">Novas fotos são de</span><select className="campo" value={peca} onChange={(e) => setPeca(e.target.value)}><option value="">Geral do veículo</option>{pecas.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</select></label>
      <Fotos orcamento={id} org={org} peca={peca || null} todas pecas={pecas} fotos={lista} mudar={(f) => { setLista(f); router.refresh(); }} />
    </div>
  );
}
