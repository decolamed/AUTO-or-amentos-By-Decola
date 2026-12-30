"use client";
import { useEffect, useState } from "react";
import type { Documento } from "@/lib/orcamento";

type Pronto = { arquivos: File[]; urls: string[] };

export function Documentos({ doc, logo }: { doc: Documento; logo: string | null }) {
  const [gerando, setGerando] = useState<"pdf" | "imagem" | null>(null), [erro, setErro] = useState(""), [pronto, setPronto] = useState<Pronto | null>(null);
  useEffect(() => () => pronto?.urls.forEach((u) => URL.revokeObjectURL(u)), [pronto]);
  async function gerar(tipo: "pdf" | "imagem") {
    setGerando(tipo); setErro(""); setPronto(null);
    try {
      const m = await import("@/lib/documento"), imagens = await m.carregarImagens(doc, logo), base = `Orcamento-${doc.orcamento.code}`;
      const arquivos = tipo === "pdf" ? [new File([await m.gerarPdf(doc, imagens)], `${base}.pdf`, { type: "application/pdf" })]
        : (await m.gerarImagens(doc, imagens)).map((b, i, l) => new File([b], `${base}${l.length > 1 ? `-${i + 1}` : ""}.jpg`, { type: "image/jpeg" }));
      setPronto({ arquivos, urls: arquivos.map((a) => URL.createObjectURL(a)) });
    } catch (e) {
      setErro((e as Error).message === "fotos" ? "Uma foto não carregou. Recarregue a página e tente de novo." : "Não foi possível gerar o documento. Tente de novo.");
    }
    setGerando(null);
  }
  const compartilhavel = pronto && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: pronto.arquivos });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="botao-claro" disabled={!!gerando} onClick={() => gerar("pdf")}>{gerando === "pdf" ? "Gerando…" : "Gerar PDF"}</button>
        <button type="button" className="botao-claro" disabled={!!gerando} onClick={() => gerar("imagem")}>{gerando === "imagem" ? "Gerando…" : "Gerar imagem"}</button>
      </div>
      <div aria-live="polite">
        {erro && <p className="text-sm font-medium text-marca-escura">{erro}</p>}
        {pronto && (
          <div className="space-y-3 rounded-xl bg-fundo p-4">
            <p className="font-medium">{pronto.arquivos.length > 1 ? `${pronto.arquivos.length} imagens prontas` : "Arquivo pronto"}</p>
            <div className="flex flex-wrap gap-2">
              {compartilhavel && <button type="button" className="botao" onClick={() => { void navigator.share({ files: pronto.arquivos, title: `Orçamento ${doc.orcamento.code}` }).catch(() => undefined); }}>Compartilhar</button>}
              {pronto.arquivos.map((a, i) => <a key={a.name} className="botao-claro" href={pronto.urls[i]} download={a.name}>{pronto.arquivos.length > 1 ? `Baixar ${i + 1}` : "Baixar"}</a>)}
              {pronto.arquivos[0].type === "application/pdf" && <a className="botao-claro" href={pronto.urls[0]} target="_blank" rel="noopener noreferrer">Abrir e imprimir</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
