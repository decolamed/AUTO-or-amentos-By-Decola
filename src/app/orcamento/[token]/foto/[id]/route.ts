import { LINK_CLIENTE } from "@/lib/orcamento";

// Entrega a foto só para quem tem o link do orçamento; a conferência acontece na função do Supabase.
export async function GET(_: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!LINK_CLIENTE.test(token) || !/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/foto-publica`, {
    method: "POST", cache: "no-store", body: JSON.stringify({ token, foto: id }),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
  });
  if (!r.ok) return new Response(null, { status: r.status === 404 ? 404 : 502 });
  return new Response(r.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=600" } });
}
