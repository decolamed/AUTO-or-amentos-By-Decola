"use client";
import { useEffect, useState } from "react";
const id = "11111111-1111-4111-8111-111111111111";
// [endereço, cliques em sequência]
const R: [string, string[]][] = [["/", []], ["/orcamentos", []], [`/orcamentos/${id}`, ["Fotos (0)", "Andamento", "Histórico", "Resumo", "@Compartilhar"]], [`/orcamentos/${id}/editar`, ["2Peças e serviços", "@Porta dianteira esquerda", "+ Adicionar outro serviço", "@Concluir peça", "3Revisão"]], ["/orcamentos/novo", ["Selecionar veículo", "Não está na lista"]],
  ["/acompanhamento", []], ["/mais", ["Instalar no computador"]], ["/equipe", []], ["/servicos", ["Novo serviço"]], ["/biblioteca", ["Novo veículo", "Desenhos", "Peças da oficina"]], ["/configuracoes", ["Criar minha cor"]], ["/configuracoes/cores", ["Nova cor", "Criar minha cor"]], ["/configuracoes/modulos", []], ["/conta", ["Apagar minha conta"]],
  ["/bem-vindo?rever=1", [...Array(7).fill("Próximo"), "Instalar no computador"]], ["/cadastro-guiado", ["Continuar", "Continuar", "Continuar", "Continuar", "Continuar", "Pular", "Pular", "Criar minha cor", "Continuar", "Continuar", "Continuar", "Pular", "Concluir"]], ["/entrar", []], ["/cadastro", []], ["/convite/x", []], ["/nova-oficina", []]];
const espera = (n: number) => new Promise((r) => setTimeout(r, n));
export default function Teste() {
  const [log, setLog] = useState<string[]>([]), [w, setW] = useState(360), [src, setSrc] = useState(""), [fim, setFim] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search), so = q.get("rota");
    if (so) { setW(Number(q.get("w"))); setSrc(so);
      const f = document.querySelector("iframe")!;
      (async () => { await espera(2500); for (const c of (q.get("c") ?? "").split("|").filter(Boolean)) { [...f.contentDocument!.querySelectorAll<HTMLElement>("button, a")].reverse().find((e) => e.textContent?.trim().startsWith(c))?.click(); await espera(700); } if (q.get("y")) f.contentWindow!.scrollTo(0, Number(q.get("y"))); setFim(true); })(); return; }
    (async () => {
      const f = document.querySelector("iframe")!, faltou = new Set<string>(); let telas = 0;
      for (const largura of (q.get("w") ?? "320,360,412,768,1024,1366,1920").split(",").map(Number)) for (const [rota, cliques] of R) {
        setW(largura);
        await new Promise<void>((ok) => { f.onload = () => ok(); setSrc(`${rota}${rota.includes("?") ? "&" : "?"}t=${largura}`); setTimeout(ok, 9000); });
        await espera(450);
        const medir = (passo: string) => {
          const d = f.contentDocument!, larg = d.documentElement.clientWidth, ruins: string[] = []; telas++;
          for (const e of d.body.querySelectorAll<HTMLElement>("*")) {
            const r = e.getBoundingClientRect(); if (!r.width || !r.height || (r.right <= larg + 1 && r.left >= -1) || e.closest("svg, .sr-only")) continue;
            let p = e.parentElement, preso = false; while (p && p !== d.body) { const o = f.contentWindow!.getComputedStyle(p).overflowX; if (o !== "visible") { preso = true; break; } p = p.parentElement; }
            if (!preso) ruins.push(`${e.tagName}.${String(e.className).slice(0, 50)}=${Math.round(r.right)}`);
          }
          for (const e of d.body.querySelectorAll<HTMLElement>("button, a, h1, h2, label, p")) if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && f.contentWindow!.getComputedStyle(e).display !== "inline" && !e.closest(".sr-only") && !String(e.className).includes("truncate")) ruins.push(`texto ${e.textContent?.slice(0, 25)}`);
          if (ruins.length) setLog((l) => [...l, `${largura} ${rota} [${passo}] ${ruins.slice(0, 3).join(" ; ")}`]);
        };
        medir("aberta");
        for (const c of cliques) {
          const alvo = [...f.contentDocument!.querySelectorAll<HTMLElement>("main button, main summary, main a, main path, dialog button, [role=dialog] button")].reverse().find((e) => (e.tagName === "path" ? e.querySelector("title")?.textContent === c && !!e.getClientRects().length : e.textContent?.trim() === c || (c[0] === "@" && e.tagName === "BUTTON" && !!e.textContent?.trim().startsWith(c.slice(1))) || (c === "Selecionar veículo" && e.tagName === "BUTTON" && !!e.textContent?.includes(c))));
          if (!alvo) { faltou.add(`${rota}: ${c}`); continue; }
          if (alvo instanceof (f.contentWindow as unknown as typeof globalThis).SVGElement) alvo.dispatchEvent(new (f.contentWindow as unknown as typeof globalThis).MouseEvent("click", { bubbles: true })); else alvo.click();
          await espera(c === "Continuar" ? 900 : 350); medir(c);
        }
      }
      setLog((l) => [...l, `TELAS ${telas}`, ...[...faltou].map((x) => `sem botão ${x}`)]); setFim(true);
    })();
  }, []);
  return <main><h1>{fim ? "TERMINOU" : "VERIFICANDO"}</h1><ul>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>{src !== "" || !fim ? <iframe title="t" src={src || undefined} style={{ width: w, height: 800, border: "1px solid red", background: "#fff", maxWidth: "none" }} /> : null}</main>;
}
