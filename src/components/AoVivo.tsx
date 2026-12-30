"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

/** Atualiza a tela quando alguém da equipe, ou o cliente, muda um orçamento. */
export function AoVivo({ org }: { org: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseNavegador(); let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => { clearTimeout(relogio); relogio = setTimeout(() => router.refresh(), 500); };
    const canal = sb.channel(`orcamentos-${org}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "budgets", filter: `organization_id=eq.${org}` }, atualizar).subscribe();
    const voltou = () => { if (document.visibilityState === "visible") atualizar(); };
    document.addEventListener("visibilitychange", voltou);
    return () => { clearTimeout(relogio); document.removeEventListener("visibilitychange", voltou); void sb.removeChannel(canal); };
  }, [org, router]);
  return null;
}
