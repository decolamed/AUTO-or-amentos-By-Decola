"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contexto } from "@/lib/contexto";
import { mensagemErro } from "@/lib/erros";
import { LINK_CLIENTE, MODULOS } from "@/lib/orcamento";
import { supabaseServidor } from "@/lib/supabase/server";
import { ehCategoria } from "@/lib/veiculos/tipos";
import type { Estado } from "./acoes";

const texto = (f: FormData, c: string) => String(f.get(c) ?? "").trim();
const SEM_PERMISSAO: Estado = { erro: "Você não tem permissão para isso." };

async function rodar(funcao: string, args: Record<string, unknown>, ok: string): Promise<Estado> {
  const { supabase } = await contexto();
  const { error } = await supabase.rpc(funcao, args);
  if (error) return { erro: mensagemErro(error) };
  revalidatePath("/", "layout");
  return { ok };
}

export const mudarStatus = async (_: Estado, f: FormData) => rodar("set_budget_status", { p_id: texto(f, "id"), p_status: texto(f, "status") }, "Status atualizado.");
export const recuperarOrcamento = async (_: Estado, f: FormData) => rodar("restore_budget", { p_id: texto(f, "id") }, "Orçamento recuperado.");
export const cancelarLink = async (_: Estado, f: FormData) => rodar("revoke_share", { p_id: texto(f, "id") }, "Link cancelado.");
export const atualizarExecucao = async (_: Estado, f: FormData) => rodar("set_execution", { p_id: texto(f, "id"), p_status: texto(f, "status"), p_note: texto(f, "nota") }, "Andamento atualizado.");
export const criarLink = async (_: Estado, f: FormData) => rodar("share_budget", { p_id: texto(f, "id") }, "Link pronto.");
export async function excluirOrcamento(_: Estado, f: FormData): Promise<Estado> {
  const r = await rodar("delete_budget", { p_id: texto(f, "id") }, "Orçamento excluído.");
  if (r?.erro) return r;
  redirect("/orcamentos");
}

export async function responderOrcamento(token: string, aprovar: boolean, versao: number): Promise<{ erro?: string }> {
  if (!LINK_CLIENTE.test(token) || typeof aprovar !== "boolean" || !Number.isInteger(versao)) return { erro: "Resposta inválida." };
  const { error } = await (await supabaseServidor()).rpc("public_respond", { p_token: token, p_approve: aprovar, p_version: versao });
  if (error) return { erro: mensagemErro(error) };
  revalidatePath(`/orcamento/${token}`);
  return {};
}

export async function salvarServico(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto(), id = texto(f, "id"), name = texto(f, "nome");
  if (!name || name.length > 80) return { erro: "Informe um nome de até 80 letras." };
  const linha = { name, description: texto(f, "descricao") || null, category_id: texto(f, "categoria") || null };
  const r = id ? await supabase.from("services_catalog").update(linha).eq("id", id).eq("organization_id", oficina.id).select("id")
    : await supabase.from("services_catalog").insert({ ...linha, organization_id: oficina.id }).select("id");
  if (r.error) return { erro: r.error.code === "23505" ? "Já existe um serviço com esse nome. Veja também os desativados." : mensagemErro(r.error) };
  if (!r.data.length) return SEM_PERMISSAO;
  revalidatePath("/servicos");
  return { ok: "Serviço salvo." };
}
async function alternar(tabela: "services_catalog" | "custom_parts" | "service_categories", f: FormData, caminho: string): Promise<Estado> {
  const { supabase, oficina } = await contexto(), active = texto(f, "ativo") === "sim";
  const { data, error } = await supabase.from(tabela).update({ active }).eq("id", texto(f, "id")).eq("organization_id", oficina.id).select("id");
  if (error) return { erro: mensagemErro(error) };
  if (!data.length) return SEM_PERMISSAO;
  revalidatePath(caminho);
  return { ok: active ? "Ativado." : "Desativado." };
}
export const alternarServico = async (_: Estado, f: FormData) => alternar("services_catalog", f, "/servicos");
export const alternarPeca = async (_: Estado, f: FormData) => alternar("custom_parts", f, "/biblioteca");
export const alternarCategoria = async (_: Estado, f: FormData) => alternar("service_categories", f, "/configuracoes/cores");

export async function salvarPeca(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto(), name = texto(f, "nome"), cat = texto(f, "categoria");
  if (!name || name.length > 80) return { erro: "Informe um nome de até 80 letras." };
  const { error } = await supabase.from("custom_parts").insert({ organization_id: oficina.id, name, vehicle_category: ehCategoria(cat) ? cat : null });
  if (error) return { erro: error.code === "23505" ? "Já existe uma peça com esse nome. Veja também as desativadas." : mensagemErro(error) };
  revalidatePath("/biblioteca");
  return { ok: "Peça adicionada." };
}
export async function salvarVeiculo(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto(), id = texto(f, "id"), category = texto(f, "categoria");
  const ano = (c: string) => (texto(f, c) ? Number(texto(f, c)) : null), de = ano("de"), ate = ano("ate");
  const brand = texto(f, "marca"), model = texto(f, "modelo");
  if (!brand || !model || !ehCategoria(category)) return { erro: "Informe marca, modelo e tipo." };
  if ([de, ate].some((a) => a !== null && !(a >= 1950 && a <= 2100)) || (de && ate && de > ate)) return { erro: "Confira os anos." };
  const linha = { brand, model, category, year_from: de, year_to: ate };
  const r = id ? await supabase.from("vehicles_catalog").update(linha).eq("id", id).eq("organization_id", oficina.id).select("id")
    : await supabase.from("vehicles_catalog").insert({ ...linha, organization_id: oficina.id }).select("id");
  if (r.error) return { erro: r.error.code === "23505" ? "Este veículo já está na biblioteca." : mensagemErro(r.error) };
  if (!r.data.length) return SEM_PERMISSAO;
  revalidatePath("/biblioteca");
  return { ok: "Veículo salvo." };
}
export async function excluirVeiculo(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina } = await contexto();
  const { data, error } = await supabase.from("vehicles_catalog").delete().eq("id", texto(f, "id")).eq("organization_id", oficina.id).select("id");
  if (error) return { erro: mensagemErro(error) };
  if (!data.length) return SEM_PERMISSAO;
  revalidatePath("/biblioteca");
  return { ok: "Veículo removido." };
}
export async function salvarCategoria(_: Estado, f: FormData): Promise<Estado> {
  const { supabase, oficina, gerente } = await contexto(), id = texto(f, "id"), name = texto(f, "nome"), color = texto(f, "cor");
  if (!gerente) return { erro: "Só o gerente pode mudar as cores." };
  if (!name || name.length > 40) return { erro: "Informe um nome de até 40 letras." };
  if (!/^#[0-9a-f]{6}$/i.test(color)) return { erro: "Cor inválida." };
  const linha = { name, color, description: texto(f, "descricao") || null };
  const r = id ? await supabase.from("service_categories").update(linha).eq("id", id).eq("organization_id", oficina.id).select("id")
    : await supabase.from("service_categories").insert({ ...linha, organization_id: oficina.id, position: Math.floor(Date.now() / 1000) }).select("id");
  if (r.error) return { erro: mensagemErro(r.error) };
  if (!r.data.length) return SEM_PERMISSAO;
  revalidatePath("/configuracoes/cores");
  return { ok: "Cor salva." };
}
async function salvarOpcoes(linha: Record<string, unknown>): Promise<Estado> {
  const { supabase, oficina, gerente } = await contexto();
  if (!gerente) return { erro: "Só o gerente pode mudar as configurações." };
  const { error } = await supabase.from("organizations").update(linha).eq("id", oficina.id);
  if (error) return { erro: mensagemErro(error) };
  revalidatePath("/", "layout");
  return { ok: "Salvo." };
}
export const salvarModulos = async (_: Estado, f: FormData) => salvarOpcoes({ modules: f.getAll("modulo").map(String).filter((m) => m in MODULOS) });
export const salvarTextos = async (_: Estado, f: FormData) => salvarOpcoes({ default_notes: texto(f, "notas") || null, share_message: texto(f, "mensagem") || null });
