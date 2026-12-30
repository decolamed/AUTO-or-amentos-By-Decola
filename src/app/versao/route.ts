/** Versão publicada. O app aberto compara com a dele para saber se ficou antigo. */
export const dynamic = "force-static";
export const GET = () => new Response(process.env.VERSAO_APP ?? "", { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
