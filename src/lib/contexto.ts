export type Papel = "manager" | "employee";
export type Oficina = { id: string; name: string; logo_path: string | null; phone: string | null; whatsapp: string | null; address: string | null; email: string | null; extra_info: string | null; brand_color: string; budget_prefix: string; modules: string[]; default_notes: string | null; share_message: string | null };
export const NOME_PAPEL: Record<Papel, string> = { manager: "Gerente", employee: "Funcionário" };
export const COOKIE_OFICINA = "oficina";
export const urlLogo = (c: string | null) => c;
const id = "11111111-1111-4111-8111-111111111111", agora = "2026-12-30T03:05:00Z";
const b = { id, organization_id: id, number: 2, code: "ORC-0002", status: "approved", client_name: "Maria Aparecida dos Santos Albuquerque Fernandes", client_phone: "(89) 90000-0000", brand: "Fiat", model: "Toro", year: "2021", color: "Branca perolizada", plate: "ABC1D23", vehicle_category: "picape_media", notes: "Prazo de cinco dias úteis.", warranty: "90 dias", valid_until: "2027-01-10", discount_type: "fixed", discount_value: 0, subtotal: 12350, discount_amount: 100, total: 12250, execution: "in_progress", version: 3, created_at: agora, updated_at: agora, deleted_at: null, answered_at: agora };
const pr = { full_name: "Maria Aparecida dos Santos" };
const T: Record<string, unknown[]> = {
  budgets_view: [b, { ...b, id: id.replace(/1$/, "2"), code: "ORC-0001", status: "sent", execution: null }, { ...b, id: id.replace(/1$/, "3"), code: "ORC-0003", status: "draft", execution: null, client_name: "" }],
  budget_events: [{ id: 1, kind: "client_approved", detail: "", created_at: agora, budget_id: id, budgets: b, profiles: null }, { id: 2, kind: "status", detail: "sent", created_at: agora, budget_id: id, budgets: b, profiles: pr }],
  budget_parts: [{ part_key: "porta_d_e", name: "Porta dianteira esquerda", position: 0, budget_services: [{ name: "Pintura", description: "Pintura completa com verniz e polimento final da peça", amount: 12000, category_id: "a", position: 0 }, { name: "Desamassar", description: "", amount: 350, category_id: "b", position: 1 }] }],
  budget_photos: [], execution_updates: [{ id: 1, status: "in_progress", note: "Peça chegou", created_at: agora, profiles: pr }], public_budget_tokens: [{ token: "0002-abcdefgh" }],
  service_categories: [["a", "Funilaria/Pintura", "#1D6FE8"], ["b", "Reparo", "#F5C400"], ["c", "Substituição", "#E5171F"], ["d", "Outros serviços", "#8B2FE0"]].map(([i, name, color]) => ({ id: i, name, color, description: "Exemplo de descrição da categoria", active: true })),
  services_catalog: ["Pintura", "Desamassar", "Recuperar peça", "Substituição de peça", "Preparação"].map((name, i) => ({ id: `s${i}`, name, description: null, category_id: "abcda"[i], module: null, active: true })),
  vehicles_catalog: [["Volkswagen", "Gol", "hatch"], ["Volkswagen", "T-Cross", "suv"], ["Mercedes-Benz", "Sprinter", "van"], ["Fiat", "Toro", "caminhonete"]].map(([brand, model, category], i) => ({ id: `v${i}`, organization_id: i === 3 ? id : null, brand, model, category, year_from: null, year_to: null })),
  custom_parts: [{ id: "p", name: "Para-barro dianteiro esquerdo", vehicle_category: null, active: true }],
  organization_members: [{ user_id: id, role: "manager", profiles: pr }, { user_id: "x", role: "employee", profiles: { full_name: "João Pedro Nascimento de Oliveira" } }], invitations: [{ id: "i", role: "employee", max_uses: 5, uses: 1, expires_at: "2027-01-06T00:00:00Z" }],
};
function consulta(dados: unknown): unknown {
  let um = false;
  const p: unknown = new Proxy({}, { get: (_, k) => k === "then" ? (ok: (v: unknown) => void) => ok({ data: um ? (dados as unknown[])[0] ?? null : dados, error: null, count: 3 }) : () => { if (k === "single" || k === "maybeSingle") um = true; return p; } });
  return p;
}
const supabase = { from: (t: string) => consulta(T[t] ?? []), rpc: (n: string) => consulta(n === "budget_counts" ? [{ status: "execution", total: 1 }, { status: "approved", total: 12 }, { status: "sent", total: 3 }] : "x") } as unknown as Awaited<ReturnType<typeof import("./supabase/server").supabaseServidor>>;
export const contexto = async () => {
  const oficina: Oficina = { id, name: "Edmar Auto Car", logo_path: "/oficinas/edmar-auto-car.png", phone: "(89) 99403-5774", whatsapp: "(89) 98124-7434", address: null, email: null, extra_info: null, brand_color: "#D90A12", budget_prefix: "ORC", modules: [], default_notes: null, share_message: null };
  return { supabase, usuario: { id, email: "maria.aparecida.albuquerque@exemplo.com.br", nome: "Maria Aparecida dos Santos", apresentado: true }, oficina, papel: "manager" as Papel, gerente: true, oficinas: [{ papel: "manager" as Papel, oficina }] };
};
