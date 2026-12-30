"use client";
import { confirmar } from "./Confirmacao";
import { useEffect, useRef, useState } from "react";
import { nomeDaPeca } from "@/lib/orcamento";
import { supabaseNavegador } from "@/lib/supabase/client";

export type Foto = { id: string; part_key: string | null; caption: string; path: string; url: string };
type Props = { orcamento: string; org: string; peca: string | null; todas?: boolean; pecas: { key: string; name: string }[]; fotos: Foto[]; mudar: (atualizar: (f: Foto[]) => Foto[]) => void; antes?: () => Promise<string | null> };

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

type Envio = { chave: string; blob: Blob; url: string; erro?: string };

export function Fotos({ orcamento, org, peca, todas, pecas, fotos, mudar, antes }: Props) {
  const [envios, setEnvios] = useState<Envio[]>([]), [preparando, setPreparando] = useState(false), [erro, setErro] = useState("");
  const vez = useRef<Promise<unknown>>(Promise.resolve());
  const minhas = todas ? fotos : fotos.filter((f) => f.part_key === peca), enviando = envios.some((e) => !e.erro);
  useEffect(() => {
    if (!enviando) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [enviando]);

  // A foto sobe assim que é escolhida, uma de cada vez. Não existe segundo botão para confirmar.
  async function enviar(e: Envio) {
    const falhou = (m: string) => setEnvios((l) => l.map((x) => (x.chave === e.chave ? { ...x, erro: m } : x)));
    setEnvios((l) => l.map((x) => (x.chave === e.chave ? { ...x, erro: undefined } : x)));
    const problema = antes ? await antes() : null;
    if (problema) return falhou(problema);
    const sb = supabaseNavegador(), path = `${org}/${orcamento}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from("fotos").upload(path, e.blob, { contentType: "image/jpeg" }).catch(() => ({ error: true }));
    if (up.error) return falhou("Não foi enviada. Confira a internet.");
    const reg = await sb.rpc("add_photo", { p_id: orcamento, p_part: peca ?? "", p_path: path, p_caption: "" });
    if (reg.error) { void sb.storage.from("fotos").remove([path]); return falhou(reg.error.code === "P0001" ? reg.error.message : "Não foi enviada. Confira a internet."); }
    const { data } = await sb.storage.from("fotos").createSignedUrl(path, 7200);
    mudar((l) => [...l, { id: reg.data as string, part_key: peca, caption: "", path, url: data?.signedUrl ?? e.url }]);
    setEnvios((l) => l.filter((x) => x.chave !== e.chave));
  }
  const naFila = (e: Envio) => { vez.current = vez.current.then(() => enviar(e)).catch(() => setEnvios((l) => l.map((x) => (x.chave === e.chave ? { ...x, erro: "Não foi enviada. Tente de novo." } : x)))); };

  async function escolher(ev: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = [...(ev.target.files ?? [])].slice(0, 12); ev.target.value = "";
    setErro(""); setPreparando(true);
    for (const a of arquivos) {
      try { const blob = await reduzir(a), e: Envio = { chave: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) }; setEnvios((l) => [...l, e]); naFila(e); }
      catch { setErro("Uma das imagens não pôde ser aberta. Use JPG ou PNG."); }
    }
    setPreparando(false);
  }
  async function descrever(f: Foto, caption: string) {
    if (caption === f.caption) return;
    setErro("");
    const { data, error } = await supabaseNavegador().from("budget_photos").update({ caption }).eq("id", f.id).select("id");
    if (error || !data?.length) setErro("A descrição não foi salva. Tente de novo.");
    else mudar((l) => l.map((x) => (x.id === f.id ? { ...x, caption } : x)));
  }
  async function remover(f: Foto) {
    if (!(await confirmar({ titulo: "Excluir esta foto?", texto: "Ela não pode ser recuperada.", acao: "Excluir foto", perigo: true }))) return;
    setErro("");
    const sb = supabaseNavegador(), { data, error } = await sb.from("budget_photos").delete().eq("id", f.id).select("id");
    if (error || !data?.length) return setErro("Não foi possível excluir a foto.");
    await sb.storage.from("fotos").remove([f.path]);
    mudar((l) => l.filter((x) => x.id !== f.id));
  }
  const rotulo = `botao-claro cursor-pointer focus-within:outline-3 focus-within:outline-amber-500 ${preparando ? "opacity-60" : ""}`;
  const quadro = "aspect-4/3 w-full rounded-xl bg-zinc-200 object-contain";
  return (
    <div className="space-y-3">
      {(minhas.length > 0 || envios.length > 0) && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {minhas.map((f) => {
            const nome = todas ? nomeDaPeca(f.part_key, pecas) : "Foto da peça";
            return (
              <li key={f.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <a href={f.url} target="_blank" rel="noopener noreferrer"><img src={f.url} alt={f.caption || nome} loading="lazy" className={quadro} /></a>
                {todas && <p className="mt-1 text-sm font-medium">{nome}</p>}
                <input className="campo mt-1 min-h-11 text-sm" maxLength={160} placeholder="Descrição (opcional)" aria-label={`Descrição: ${nome}`} defaultValue={f.caption} onBlur={(e) => void descrever(f, e.target.value.trim())} />
                <button type="button" className="min-h-11 text-sm font-semibold text-marca-escura underline" onClick={() => remover(f)}>Excluir</button>
              </li>
            );
          })}
          {envios.map((e) => (
            <li key={e.chave}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.url} alt="Foto sendo enviada" className={`${quadro} ${e.erro ? "" : "opacity-50"}`} />
              {e.erro ? (
                <div><p className="mt-1 text-sm font-medium text-marca-escura">{e.erro}</p>
                  <button type="button" className="mr-4 min-h-11 text-sm font-semibold underline" onClick={() => naFila(e)}>Tentar de novo</button>
                  <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setEnvios((l) => l.filter((x) => x.chave !== e.chave))}>Descartar</button></div>
              ) : <p role="status" className="mt-1 text-sm font-medium">Enviando…</p>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={rotulo}>Tirar foto<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={preparando} onChange={escolher} /></label>
        <label className={rotulo}>Escolher da galeria<input type="file" accept="image/*" multiple className="sr-only" disabled={preparando} onChange={escolher} /></label>
      </div>
      <p className="text-sm text-apoio">As fotos são salvas sozinhas e aparecem no PDF e no link do cliente.</p>
      <p aria-live="polite" className="text-sm font-medium text-marca-escura empty:hidden">{erro}</p>
    </div>
  );
}
