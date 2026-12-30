import { paraBanco, type Dados, type Status } from "./orcamento";
import { supabaseNavegador } from "./supabase/client";

// Cada alteração vai primeiro para o aparelho; depois é enviada ao banco. Assim nada se perde sem internet.
export type Rascunho = { id: string; org: string; dados: Dados; version: number; code: string; save: string; conflito?: number; em: number };
export type Resultado =
  | { tipo: "salvo"; version: number; code: string; status: Status }
  | { tipo: "conflito"; version: number } | { tipo: "offline" } | { tipo: "erro"; mensagem: string; login?: boolean };

const PREFIXO = "ao:rascunho:";
const chave = (org: string, id: string) => `${PREFIXO}${org}:${id}`;

export function guardar(r: Rascunho) {
  try { localStorage.setItem(chave(r.org, r.id), JSON.stringify(r)); return true; } catch { return false; }
}
export function ler(org: string, id: string): Rascunho | null {
  try { const t = localStorage.getItem(chave(org, id)); return t ? (JSON.parse(t) as Rascunho) : null; } catch { return null; }
}
export function descartar(org: string, id: string) {
  try { localStorage.removeItem(chave(org, id)); } catch { /* armazenamento indisponível */ }
}
export function pendentes(org: string): Rascunho[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(`${PREFIXO}${org}:`))
      .map((k) => JSON.parse(localStorage.getItem(k)!) as Rascunho).sort((a, b) => b.em - a.em);
  } catch { return []; }
}

export async function enviar(r: Rascunho): Promise<Resultado> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { tipo: "offline" };
  try {
    const { data, error, status } = await supabaseNavegador().rpc("save_budget", {
      p_id: r.id, p_org: r.org, p_version: r.version, p_save: r.save, p_data: paraBanco(r.dados),
    });
    if (error) {
      if (status === 0 || /fetch|network|load failed/i.test(error.message)) return { tipo: "offline" };
      if (status === 401) return { tipo: "erro", login: true, mensagem: "Sua sessão terminou. Entre de novo; o rascunho está guardado neste aparelho." };
      return { tipo: "erro", mensagem: error.code === "P0001" ? error.message : error.code === "23514" ? "Algum campo está longo demais. Encurte e tente de novo." : "Não foi possível salvar. O rascunho está guardado neste aparelho." };
    }
    if (data.conflict) return { tipo: "conflito", version: data.version };
    return { tipo: "salvo", version: data.version, code: data.code, status: data.status };
  } catch { return { tipo: "offline" }; }
}

/** Orçamento aberto no editor: o sincronizador não mexe nele. */
export const emEdicao = new Set<string>();

export async function sincronizar(org: string) {
  let enviados = 0;
  for (const r of pendentes(org)) {
    if (emEdicao.has(r.id) || r.conflito) continue;
    const res = await enviar(r);
    if (res.tipo === "offline") break;
    const atual = ler(org, r.id);
    if (res.tipo === "salvo" && atual?.save === r.save) { descartar(org, r.id); enviados++; }
    if (res.tipo === "conflito" && atual) guardar({ ...atual, conflito: res.version });
  }
  return enviados;
}
