import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";

export type Papel = "manager" | "employee";
export type Oficina = {
  id: string; name: string; logo_path: string | null; phone: string | null; whatsapp: string | null;
  address: string | null; email: string | null; extra_info: string | null; brand_color: string; budget_prefix: string;
  modules: string[]; default_notes: string | null; share_message: string | null;
};
export const NOME_PAPEL: Record<Papel, string> = { manager: "Gerente", employee: "Funcionário" };
export const COOKIE_OFICINA = "oficina";

export function urlLogo(caminho: string | null) {
  if (!caminho) return null;
  return caminho.startsWith("/") ? caminho
    : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${caminho}`;
}

/** Usuário, oficina ativa e papel. Redireciona quando falta login ou oficina. */
export const contexto = cache(async () => {
  const supabase = await supabaseServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const [perfil, vinculos] = await Promise.all([
    supabase.from("profiles").select("full_name, onboarded_at").eq("id", user.id).single(),
    supabase.from("organization_members").select("role, organizations(*)").eq("user_id", user.id).order("created_at"),
  ]);
  if (vinculos.error) throw new Error("Não foi possível carregar a oficina.");
  const oficinas = vinculos.data.map((v) => ({
    papel: v.role as Papel, oficina: v.organizations as unknown as Oficina,
  }));
  if (!oficinas.length) redirect("/nova-oficina");
  const escolhida = (await cookies()).get(COOKIE_OFICINA)?.value;
  const ativa = oficinas.find((o) => o.oficina.id === escolhida) ?? oficinas[0];
  return {
    supabase, usuario: { id: user.id, email: user.email ?? "", nome: String(perfil.data?.full_name || "Usuário"), apresentado: !!perfil.data?.onboarded_at },
    oficina: ativa.oficina, papel: ativa.papel, gerente: ativa.papel === "manager", oficinas,
  };
});
