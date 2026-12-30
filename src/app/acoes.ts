"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { contexto, COOKIE_OFICINA } from "@/lib/contexto";
import { supabaseServidor } from "@/lib/supabase/server";

export type Estado = { erro?: string; ok?: string; link?: string } | null;

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const TOKEN = /^[0-9a-f]{64}$/;
const GENERICO = "Algo deu errado. Tente de novo.";

// P0001 = mensagens escritas por nós no banco; o resto não é mostrado ao usuário.
function mensagem(erro: { code?: string; message: string }) {
  if (erro.code === "P0001") return erro.message;
  console.error(erro.code, erro.message);
  return GENERICO;
}

async function ativar(id: string) {
  (await cookies()).set(COOKIE_OFICINA, id, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 31536000,
  });
}

async function depoisDoLogin(convite: string): Promise<never> {
  redirect(TOKEN.test(convite) ? `/convite/${convite}` : "/");
}

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: texto(f, "email"), password: String(f.get("senha") ?? "") });
  if (error) {
    return { erro: error.status === 429 ? "Muitas tentativas. Espere um pouco e tente de novo."
      : error.code === "invalid_credentials" ? "E-mail ou senha incorretos." : GENERICO };
  }
  return depoisDoLogin(texto(f, "convite"));
}

export async function cadastrar(_: Estado, f: FormData): Promise<Estado> {
  const email = texto(f, "email"), senha = String(f.get("senha") ?? "");
  let r: { ok?: boolean; erro?: string };
  try {
    const resposta = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/cadastro`, {
      method: "POST", cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ nome: texto(f, "nome"), email, senha }),
    });
    r = await resposta.json();
  } catch {
    return { erro: GENERICO };
  }
  if (!r.ok) return { erro: r.erro ?? GENERICO };
  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: "Conta criada. Agora toque em Entrar." };
  return depoisDoLogin(texto(f, "convite"));
}

export async function sair() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(COOKIE_OFICINA);
  redirect("/entrar");
}

export async function criarOficina(_: Estado, f: FormData): Promise<Estado> {
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc("create_organization", { p_name: texto(f, "nome") });
  if (error) return { erro: mensagem(error) };
  await ativar(data as string);
  redirect("/");
}

export async function aceitarConvite(_: Estado, f: FormData): Promise<Estado> {
  const token = texto(f, "convite");
  if (!TOKEN.test(token)) return { erro: "Convite inválido." };
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) return { erro: mensagem(error) };
  await ativar(data as string);
  redirect("/");
}

export async function trocarOficina(f: FormData) {
  const { oficinas } = await contexto();
  const id = texto(f, "id");
  if (oficinas.some((o) => o.oficina.id === id)) await ativar(id);
  redirect("/");
}

export async function salvarOficina(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina, gerente } = await contexto();
  if (!gerente) return { erro: "Só o gerente pode mudar as configurações." };
  const nome = texto(f, "name"), email = texto(f, "email");
  const cor = texto(f, "brand_color"), prefixo = texto(f, "budget_prefix").toUpperCase();
  if (nome.length < 2 || nome.length > 80) return { erro: "O nome precisa ter de 2 a 80 letras." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Confira o e-mail da oficina." };
  if (!/^#[0-9a-f]{6}$/i.test(cor)) return { erro: "Cor inválida." };
  if (!/^[A-Z0-9]{1,6}$/.test(prefixo)) return { erro: "O prefixo aceita de 1 a 6 letras ou números." };
  const opcional = (c: string) => texto(f, c) || null;
  const { data, error } = await supabase.from("organizations").update({
    name: nome, email: email || null, brand_color: cor, budget_prefix: prefixo, phone: opcional("phone"),
    whatsapp: opcional("whatsapp"), address: opcional("address"), extra_info: opcional("extra_info"),
  }).eq("id", oficina.id).select("id");
  if (error) return { erro: error.code === "23514" ? "Algum campo está longo demais." : mensagem(error) };
  if (!data.length) return { erro: "Você não tem mais permissão para isso." };
  revalidatePath("/", "layout");
  return { ok: "Configurações salvas." };
}

export async function salvarLogo(caminho: string | null): Promise<Estado> {
  const { supabase, oficina, gerente } = await contexto();
  if (!gerente) return { erro: "Só o gerente pode mudar a logo." };
  if (caminho && !caminho.startsWith(`${oficina.id}/`)) return { erro: GENERICO };
  const { error } = await supabase.from("organizations").update({ logo_path: caminho }).eq("id", oficina.id);
  if (error) return { erro: mensagem(error) };
  revalidatePath("/", "layout");
  return { ok: caminho ? "Logo atualizada." : "Logo removida." };
}

export async function criarConvite(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto();
  const papel = texto(f, "papel") === "manager" ? "manager" : "employee";
  const { data, error } = await supabase.rpc("create_invitation", {
    p_org: oficina.id, p_role: papel, p_days: Number(f.get("dias")) || 0,
    p_max_uses: papel === "manager" ? 1 : Number(f.get("pessoas")) || 0,
  });
  if (error) return { erro: mensagem(error) };
  const h = await headers();
  revalidatePath("/equipe");
  return { ok: "Convite criado.", link: `https://${h.get("x-forwarded-host") ?? h.get("host")}/convite/${data}` };
}

export async function revogarConvite(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto();
  const { data, error } = await supabase.from("invitations").update({ revoked_at: new Date().toISOString() })
    .eq("id", texto(f, "id")).eq("organization_id", oficina.id).select("id");
  if (error) return { erro: mensagem(error) };
  if (!data.length) return { erro: "Você não tem permissão para isso." };
  revalidatePath("/equipe");
  return { ok: "Convite cancelado." };
}

export async function mudarPapel(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto();
  const role = texto(f, "papel") === "manager" ? "manager" : "employee";
  const { data, error } = await supabase.from("organization_members").update({ role })
    .eq("user_id", texto(f, "id")).eq("organization_id", oficina.id).select("user_id");
  if (error) return { erro: mensagem(error) };
  if (!data.length) return { erro: "Você não tem permissão para isso." };
  revalidatePath("/", "layout");
  return { ok: "Perfil alterado." };
}

export async function removerMembro(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto();
  const { data, error } = await supabase.from("organization_members").delete()
    .eq("user_id", texto(f, "id")).eq("organization_id", oficina.id).select("user_id");
  if (error) return { erro: mensagem(error) };
  if (!data.length) return { erro: "Você não tem permissão para isso." };
  revalidatePath("/", "layout");
  return { ok: "Pessoa removida." };
}

export async function salvarNome(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, usuario } = await contexto();
  const nome = texto(f, "nome");
  if (nome.length < 2 || nome.length > 120) return { erro: "Informe seu nome." };
  const { error } = await supabase.from("profiles").update({ full_name: nome }).eq("id", usuario.id);
  if (error) return { erro: mensagem(error) };
  revalidatePath("/", "layout");
  return { ok: "Nome atualizado." };
}

export async function mudarSenha(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, usuario } = await contexto();
  const nova = String(f.get("nova") ?? "");
  if (nova.length < 8 || nova.length > 72) return { erro: "A nova senha precisa ter de 8 a 72 caracteres." };
  const { error: atual } = await supabase.auth.signInWithPassword({ email: usuario.email, password: String(f.get("atual") ?? "") });
  if (atual) return { erro: "A senha atual não confere." };
  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) return { erro: error.code === "same_password" ? "Escolha uma senha diferente da atual." : error.code === "weak_password" ? "Escolha uma senha mais forte." : GENERICO };
  return { ok: "Senha alterada." };
}

export async function sairDaOficina(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, usuario } = await contexto();
  const { data, error } = await supabase.from("organization_members").delete()
    .eq("user_id", usuario.id).eq("organization_id", texto(f, "id")).select("user_id");
  if (error) return { erro: error.code === "P0001" ? "Você é o único gerente. Coloque outra pessoa como gerente, em Equipe, antes de sair." : mensagem(error) };
  if (!data.length) return { erro: GENERICO };
  (await cookies()).delete(COOKIE_OFICINA);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function apagarConta(_: Estado, f: FormData): Promise<Estado> {
  const supabase = await supabaseServidor();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { erro: "Entre na sua conta de novo." };
  let r: { ok?: boolean; erro?: string };
  try {
    const resposta = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/apagar-conta`, {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ senha: String(f.get("senha_apagar") ?? "") }),
    });
    r = await resposta.json();
  } catch {
    return { erro: GENERICO };
  }
  if (!r.ok) return { erro: r.erro ?? GENERICO };
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(COOKIE_OFICINA);
  redirect("/entrar");
}

export async function concluirApresentacao(): Promise<void> {
  const { supabase, usuario } = await contexto();
  const { error } = await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", usuario.id);
  if (error) throw new Error("Não foi possível continuar.");
  revalidatePath("/", "layout");
}

const CAMPOS_GUIADOS = ["name", "phone", "whatsapp", "address", "email", "brand_color", "budget_prefix", "share_message", "default_notes"];
/** Cadastro guiado: cada resposta é salva na hora. */
export async function salvarResposta(campo: string, valor: string): Promise<{ erro?: string }> {
  const { supabase, oficina, usuario, gerente } = await contexto();
  let v: string | null = String(valor).trim();
  if (campo === "full_name") {
    if (v.length < 2 || v.length > 120) return { erro: "Escreva seu nome." };
    const { error } = await supabase.from("profiles").update({ full_name: v }).eq("id", usuario.id);
    if (error) return { erro: mensagem(error) };
  } else {
    if (!gerente || !CAMPOS_GUIADOS.includes(campo)) return { erro: "Só o gerente pode mudar as informações da oficina." };
    if (campo === "name" && (v.length < 2 || v.length > 80)) return { erro: "O nome precisa ter de 2 a 80 letras." };
    if (campo === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { erro: "Confira o e-mail." };
    if ((campo === "phone" || campo === "whatsapp") && v && !/^\d{10,13}$/.test(v.replace(/\D/g, ""))) return { erro: "Escreva o número com DDD." };
    if (campo === "budget_prefix") { v = v.toUpperCase(); if (!/^[A-Z0-9]{1,6}$/.test(v)) return { erro: "Use de 1 a 6 letras ou números." }; }
    if (campo === "brand_color" && !/^#[0-9a-f]{6}$/i.test(v)) return { erro: "Cor inválida." };
    const { data, error } = await supabase.from("organizations").update({ [campo]: v || null }).eq("id", oficina.id).select("id");
    if (error) return { erro: error.code === "23514" ? "O texto está longo demais." : mensagem(error) };
    if (!data.length) return { erro: "Você não tem mais permissão para isso." };
  }
  revalidatePath("/", "layout");
  return {};
}
