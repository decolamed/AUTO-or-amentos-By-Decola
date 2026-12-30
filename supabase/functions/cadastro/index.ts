// Cria a conta já confirmada, porque o envio de e-mails ainda não está configurado.
import { createClient } from "npm:@supabase/supabase-js@2";

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta({ erro: "Método inválido." }, 405);
  const dados = await req.json().catch(() => null);
  const nome = String(dados?.nome ?? "").trim();
  const email = String(dados?.email ?? "").trim().toLowerCase();
  const senha = String(dados?.senha ?? "");
  if (nome.length < 2 || nome.length > 120) return resposta({ erro: "Informe seu nome." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return resposta({ erro: "E-mail inválido." }, 400);
  if (senha.length < 8 || senha.length > 72) return resposta({ erro: "A senha precisa ter de 8 a 72 caracteres." }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: liberado } = await admin.rpc("signup_allowed");
  if (!liberado) return resposta({ erro: "Muitos cadastros agora. Tente de novo mais tarde." }, 429);

  const { error } = await admin.auth.admin.createUser({
    email, password: senha, email_confirm: true, user_metadata: { full_name: nome },
  });
  if (error) {
    if (error.code === "email_exists") return resposta({ erro: "Já existe uma conta com este e-mail. Use Entrar." }, 409);
    if (error.code === "weak_password") return resposta({ erro: "Escolha uma senha mais forte." }, 400);
    console.error("cadastro", error.code, error.message);
    return resposta({ erro: "Não foi possível criar a conta. Tente de novo." }, 500);
  }
  return resposta({ ok: true });
});
