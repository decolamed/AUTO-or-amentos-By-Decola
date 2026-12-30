"use client";
import { useEffect, useState } from "react";
import { nomeDaPeca } from "@/lib/orcamento";
import { supabaseNavegador } from "@/lib/supabase/client";

export type Foto = { id: string; part_key: string | null; caption: string; path: string; url: string };
type Props = { orcamento: string; org: string; peca: string | null; todas?: boolean; pecas: { key: string; name: string }[]; fotos: Foto[]; mudar: (f: Foto[]) => void; antes?: () => Promise<string | null> };

async function reduzir(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/jpeg", 0.82));
  } finally { URL.revokeObjectURL(url); }
}

export function Fotos({ orcamento, org, peca, todas, pecas, fotos, mudar, antes }: Props) {
  const [novas, setNovas] = useState<{ blob: Blob; url: string; legenda: string }[]>([]), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState("");
  useEffect(() => () => novas.forEach((n) => URL.revokeObjectURL(n.url)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const minhas = todas ? fotos : fotos.filter((f) => f.part_key === peca);

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = [...(e.target.files ?? [])].slice(0, 12); e.target.value = "";
    setErro(""); setOcupado(true);
    for (const a of arquivos) {
      try { const blob = await reduzir(a); setNovas((n) => [...n, { blob, url: URL.createObjectURL(blob), legenda: "" }]); }
      catch { setErro("Uma das imagens não pôde ser aberta. Use JPG ou PNG."); }
    }
    setOcupado(false);
  }
  async function adicionar() {
    setOcupado(true); setErro("");
    const problema = antes ? await antes() : null;
    if (problema) { setErro(problema); setOcupado(false); return; }
    const sb = supabaseNavegador(); let lista = fotos, restantes = novas;
    for (const n of novas) {
      const path = `${org}/${orcamento}/${crypto.randomUUID()}.jpg`;
      const up = await sb.storage.from("fotos").upload(path, n.blob, { contentType: "image/jpeg" }).catch(() => ({ error: true }));
      const reg = up.error ? null : await sb.rpc("add_photo", { p_id: orcamento, p_part: peca ?? "", p_path: path, p_caption: n.legenda.trim() });
      if (!reg || reg.error) {
        if (reg?.error) void sb.storage.from("fotos").remove([path]);
        setErro(reg?.error?.code === "P0001" ? reg.error.message : "Não foi possível enviar. Confira a internet e toque em Adicionar de novo."); break;
      }
      const { data } = await sb.storage.from("fotos").createSignedUrl(path, 7200);
      lista = [...lista, { id: reg.data as string, part_key: peca, caption: n.legenda.trim(), path, url: data?.signedUrl ?? n.url }];
      restantes = restantes.filter((r) => r !== n);
    }
    setNovas(restantes); mudar(lista); setOcupado(false);
  }
  async function remover(f: Foto) {
    if (!window.confirm("Excluir esta foto? Ela não pode ser recuperada.")) return;
    setOcupado(true); setErro("");
    const sb = supabaseNavegador(), { data, error } = await sb.from("budget_photos").delete().eq("id", f.id).select("id");
    if (error || !data?.length) setErro("Não foi possível excluir a foto.");
    else { await sb.storage.from("fotos").remove([f.path]); mudar(fotos.filter((x) => x.id !== f.id)); }
    setOcupado(false);
  }
  const rotulo = `botao-claro cursor-pointer focus-within:outline-3 focus-within:outline-amber-500 ${ocupado ? "opacity-60" : ""}`;
  return (
    <div className="space-y-3">
      {minhas.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {minhas.map((f) => {
            const nome = [todas ? nomeDaPeca(f.part_key, pecas) : "", f.caption].filter(Boolean).join(": ");
            return (
              <li key={f.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <a href={f.url} target="_blank" rel="noopener noreferrer"><img src={f.url} alt={nome || "Foto do veículo"} loading="lazy" className="aspect-4/3 w-full rounded-xl bg-fundo object-cover" /></a>
                <div className="flex items-start justify-between gap-2"><p className="pt-2 text-sm">{nome}</p><button type="button" className="min-h-11 shrink-0 text-sm font-semibold text-marca-escura underline" disabled={ocupado} onClick={() => remover(f)}>Excluir</button></div>
              </li>
            );
          })}
        </ul>
      )}
      {novas.length > 0 && (
        <div className="space-y-3 rounded-xl bg-fundo p-3">
          {novas.map((n) => (
            <div key={n.url} className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={n.url} alt="Prévia" className="size-20 rounded-lg object-cover" />
              <div className="flex-1"><input className="campo" maxLength={160} placeholder="Descrição (opcional)" aria-label="Descrição da foto" value={n.legenda} onChange={(e) => setNovas(novas.map((x) => (x === n ? { ...n, legenda: e.target.value } : x)))} />
                <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => { URL.revokeObjectURL(n.url); setNovas(novas.filter((x) => x !== n)); }}>Descartar</button></div>
            </div>
          ))}
          <button type="button" className="botao w-full" disabled={ocupado} onClick={adicionar}>{ocupado ? "Enviando…" : `Adicionar ${novas.length === 1 ? "foto" : `${novas.length} fotos`}`}</button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={rotulo}>Tirar foto<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={ocupado} onChange={escolher} /></label>
        <label className={rotulo}>Escolher da galeria<input type="file" accept="image/*" multiple className="sr-only" disabled={ocupado} onChange={escolher} /></label>
      </div>
      <p aria-live="polite" className="text-sm font-medium text-marca-escura empty:hidden">{erro}</p>
    </div>
  );
}
