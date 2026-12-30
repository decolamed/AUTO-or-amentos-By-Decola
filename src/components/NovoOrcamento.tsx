"use client";
import { useEffect, useState } from "react";
import type { Catalogo } from "@/lib/dados";
import { dadosVazios } from "@/lib/orcamento";
import { Editor } from "./Editor";

// O identificador nasce no aparelho: a tela guardada para uso sem internet nunca repete um número.
export function NovoOrcamento({ org, catalogo, notas }: { org: string; catalogo: Catalogo; notas: string }) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("r");
    setId(r && /^[0-9a-f-]{36}$/.test(r) ? r : crypto.randomUUID());
  }, []);
  if (!id) return <p className="text-apoio">Abrindo…</p>;
  return <Editor id={id} org={org} inicial={dadosVazios(notas)} version={0} code="" fotos={[]} catalogo={catalogo} />;
}
