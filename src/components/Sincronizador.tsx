"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { sincronizar } from "@/lib/rascunhos";

/** Liga o uso sem internet e envia o que ficou guardado no aparelho. */
export function Sincronizador({ org }: { org: string }) {
  const router = useRouter(), [semRede, setSemRede] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(async () => {
        // Deixa a tela de novo orçamento e seus arquivos prontos para abrir sem internet.
        const r = await fetch("/orcamentos/novo", { credentials: "same-origin" });
        if (!r.ok || r.redirected) return;
        const c = await caches.open("ao-v1"), html = await r.clone().text();
        await c.put("/orcamentos/novo", r);
        const arquivos = [...new Set(html.match(/\/_next\/static\/[^"'\\)\s]+/g) ?? [])];
        await Promise.all(arquivos.map(async (a) => { if (!(await c.match(a))) await c.add(a).catch(() => undefined); }));
      }).catch(() => undefined);
    }
    const tentar = async () => { setSemRede(!navigator.onLine); if (navigator.onLine && (await sincronizar(org))) router.refresh(); };
    void tentar();
    window.addEventListener("online", tentar); window.addEventListener("offline", tentar);
    return () => { window.removeEventListener("online", tentar); window.removeEventListener("offline", tentar); };
  }, [org, router]);
  return semRede ? <p role="status" className="bg-amber-300 px-5 py-2 text-center text-sm font-semibold text-black">Sem internet. Novos orçamentos ficam guardados neste aparelho.</p> : null;
}
