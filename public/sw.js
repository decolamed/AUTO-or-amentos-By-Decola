// Guarda o aplicativo no aparelho para abrir "Novo orçamento" sem internet.
const VERSAO = "ao-v1", NOVO = "/orcamentos/novo";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data === "limpar") e.waitUntil(caches.delete(VERSAO)); });

const SEM_REDE = `<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Sem internet</title>
<body style="margin:0;background:#111214;color:#fff;font:17px system-ui;display:grid;place-items:center;min-height:100vh;text-align:center"><div style="padding:24px">
<h1 style="font-size:24px">Sem internet</h1><p>Esta tela precisa de conexão. Você ainda pode montar um orçamento; ele será enviado quando a internet voltar.</p>
<p><a href="${NOVO}" style="display:inline-block;background:#d90a12;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-weight:600">Novo orçamento</a></p></div></body></html>`;

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/icones/")) {
    e.respondWith(caches.open(VERSAO).then(async (c) => {
      const achado = await c.match(e.request);
      if (achado) return achado;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
  } else if (e.request.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(VERSAO);
      try {
        const r = await fetch(e.request);
        if (r.ok && !r.redirected && u.pathname === NOVO) c.put(NOVO, r.clone());
        return r;
      } catch {
        const edicao = u.pathname === NOVO || u.searchParams.has("r");
        return (edicao && (await c.match(NOVO))) || new Response(SEM_REDE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
    })());
  }
});
