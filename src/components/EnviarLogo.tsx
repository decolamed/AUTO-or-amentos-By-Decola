"use client";

import { confirmar } from "./Confirmacao";
import { useState } from "react";
import { salvarLogo, type Estado } from "@/app/acoes";
import { supabaseNavegador } from "@/lib/supabase/client";

const TIPOS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function EnviarLogo({ oficinaId, atual }: { oficinaId: string; atual: string | null }) {
  const [estado, setEstado] = useState<Estado>(null);
  const [ocupado, setOcupado] = useState(false);

  async function executar(tarefa: () => Promise<Estado>) {
    setOcupado(true); setEstado(null);
    try { setEstado(await tarefa()); } catch { setEstado({ erro: "Não foi possível enviar. Tente de novo." }); }
    setOcupado(false);
  }
  const enviar = (arquivo: File) => executar(async () => {
    const ext = TIPOS[arquivo.type];
    if (!ext) return { erro: "Use uma imagem PNG, JPG ou WebP." };
    if (arquivo.size > 2 * 1024 * 1024) return { erro: "A imagem precisa ter até 2 MB." };
    const caminho = `${oficinaId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabaseNavegador().storage.from("logos").upload(caminho, arquivo, { contentType: arquivo.type });
    return error ? { erro: "Não foi possível enviar a logo." } : salvarLogo(caminho);
  });

  return (
    <div>
      <div className="flex min-h-36 items-center justify-center rounded-xl border border-linha bg-fundo p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {atual ? <img src={atual} alt="Logo atual" className="max-h-40 max-w-full object-contain" /> : <p className="text-apoio">Nenhuma logo ainda</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className={`botao-claro cursor-pointer focus-within:outline-3 focus-within:outline-amber-500 ${ocupado ? "opacity-60" : ""}`}>
          {ocupado ? "Aguarde…" : atual ? "Trocar logo" : "Enviar logo"}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={ocupado}
            onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) void enviar(a); }} />
        </label>
        {atual && <button type="button" className="botao-claro" disabled={ocupado}
          onClick={async () => { if (await confirmar({ titulo: "Remover a logo?", texto: "Os orçamentos passam a sair sem ela.", acao: "Remover logo", perigo: true })) void executar(() => salvarLogo(null)); }}>Remover</button>}
      </div>
      <p aria-live="polite" className={`mt-2 text-sm font-medium ${estado?.erro ? "text-marca-escura" : "text-green-800"}`}>{estado?.erro ?? estado?.ok}</p>
    </div>
  );
}
