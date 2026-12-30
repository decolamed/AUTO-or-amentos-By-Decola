"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const MINHA = process.env.VERSAO_APP ?? "", INTERVALO = 5 * 60_000;

/** Quando sai uma versão nova, recarrega a tela sozinho. Se a pessoa já digitou algo, só avisa. */
export function Atualizador() {
  const caminho = usePathname(), digitou = useRef(false), [aviso, setAviso] = useState(false);
  useEffect(() => { digitou.current = false; }, [caminho]);
  useEffect(() => {
    if (!MINHA) return;
    const marcar = () => { digitou.current = true; };
    const conferir = async () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const nova = await fetch("/versao", { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
      if (!/^[0-9a-f]{40}$/.test(nova) || nova === MINHA) return;
      let tentou = true;
      try { tentou = sessionStorage.getItem("ao-versao") === nova; if (!digitou.current) sessionStorage.setItem("ao-versao", nova); } catch { /* sem armazenamento, só avisa */ }
      if (digitou.current || tentou) setAviso(true); else location.reload();
    };
    const olhar = () => void conferir(), relogio = setInterval(olhar, INTERVALO);
    olhar();
    document.addEventListener("input", marcar, true);
    document.addEventListener("visibilitychange", olhar);
    window.addEventListener("online", olhar); window.addEventListener("pageshow", olhar);
    return () => { clearInterval(relogio); document.removeEventListener("input", marcar, true); document.removeEventListener("visibilitychange", olhar); window.removeEventListener("online", olhar); window.removeEventListener("pageshow", olhar); };
  }, []);
  if (!aviso) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-carvao p-3 pl-5 text-white shadow-xl">
      <p className="flex-1 text-sm">Saiu uma versão nova do app. Atualize para continuar salvando.</p>
      <button type="button" className="min-h-11 shrink-0 rounded-xl bg-white px-4 text-sm font-semibold text-tinta" onClick={() => location.reload()}>Atualizar</button>
    </div>
  );
}
