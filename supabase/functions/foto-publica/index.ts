// Devolve uma foto do orçamento quando o link do cliente é válido.
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const vazio = (status: number) => new Response(null, { status });
  if (req.method !== "POST") return vazio(405);
  const { token, foto } = (await req.json().catch(() => ({}))) as { token?: string; foto?: string };
  if (!/^\d{4,9}-[a-z0-9]{8}$/.test(token ?? "") || !/^[0-9a-f-]{36}$/.test(foto ?? "")) return vazio(404);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: caminho, error } = await admin.rpc("public_photo_path", { p_token: token, p_photo: foto });
  if (error) { console.error(error.message); return vazio(500); }
  if (!caminho) return vazio(404);
  const { data } = await admin.storage.from("fotos").download(caminho);
  return data ? new Response(data, { headers: { "Content-Type": "image/jpeg" } }) : vazio(404);
});
