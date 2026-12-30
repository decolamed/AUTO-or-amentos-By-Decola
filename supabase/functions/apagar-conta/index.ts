// Apaga a conta de quem pediu, depois de conferir a senha. Os orçamentos continuam na oficina.
import { createClient } from "npm:@supabase/supabase-js@2";

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta({ erro: "Método inválido." }, 405);
  const url = Deno.env.get("SUPABASE_URL")!, opcoes = { auth: { persistSession: false } };
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opcoes);
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /i, "");
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user?.email) return resposta({ erro: "Entre na sua conta de novo." }, 401);

  const dados = await req.json().catch(() => null);
  const { error: senha } = await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, opcoes)
    .auth.signInWithPassword({ email: user.email, password: String(dados?.senha ?? "") });
  if (senha) return resposta({ erro: senha.status === 429 ? "Muitas tentativas. Espere um pouco." : "A senha não confere." }, 400);

  const { data: sozinho, error: consulta } = await admin.rpc("sole_manager_orgs", { p_user: user.id });
  if (consulta) { console.error(consulta.message); return resposta({ erro: "Não foi possível apagar agora. Tente de novo." }, 500); }
  if (sozinho.length) return resposta({ erro: `Você é o único gerente de ${sozinho.join(", ")}. Coloque outra pessoa como gerente antes de apagar a conta.` }, 409);

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) { console.error(error.message); return resposta({ erro: "Não foi possível apagar agora. Tente de novo." }, 500); }
  return resposta({ ok: true });
});
