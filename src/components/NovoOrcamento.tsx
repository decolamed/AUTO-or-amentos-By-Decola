"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Catalogo } from "@/lib/dados";
import { dadosVazios } from "@/lib/orcamento";
import { Editor } from "./Editor";

// O identificador nasce no aparelho: a tela guardada para uso sem internet nunca repete um número.
export function NovoOrcamento({ org, catalogo, notas }: { org: string; catalogo: Catalogo; notas: string }) {
  const [id, setId] = useState<string | null>(null), caminho = usePathname();
  // Depois do primeiro salvamento o endereço muda; ao voltar para "Novo", começa outro orçamento.
  useEffect(() => {
    if (caminho !== "/orcamentos/novo") return;
    const r = new URLSearchParams(window.location.search).get("r");
    setId(r && /^[0-9a-f-]{36}$/.test(r) ? r : crypto.randomUUID());
  }, [caminho]);
  if (!id) return <p className="text-apoio">Abrindo…</p>;
  return <Editor key={id} id={id} org={org} inicial={dadosVazios(notas)} version={0} code="" fotos={[]} catalogo={catalogo} />;
}
