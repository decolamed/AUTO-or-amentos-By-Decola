
import type { contexto } from "./contexto";
import { categoriaDe, centavos, type CategoriaServico, type Dados, type Documento, type ServicoCatalogo, type Status, type VeiculoCatalogo } from "./orcamento";

type Ctx = Awaited<ReturnType<typeof contexto>>;
export type Catalogo = { categorias: CategoriaServico[]; servicos: ServicoCatalogo[]; veiculos: VeiculoCatalogo[]; pecas: { name: string; vehicle_category: string | null }[] };
const falha = (r: { error: { message: string } | null }) => { if (r.error) { console.error(r.error.message); throw new Error("Não foi possível carregar os dados."); } };

export async function catalogo({ supabase, oficina }: Ctx): Promise<Catalogo> {
  const [c, s, v, p] = await Promise.all([
    supabase.from("service_categories").select("id, name, color").eq("organization_id", oficina.id).eq("active", true).order("position"),
    supabase.from("services_catalog").select("id, name, description, category_id, module").eq("organization_id", oficina.id).eq("active", true).order("created_at").order("name"),
    supabase.from("vehicles_catalog").select("id, brand, model, category, year_from, year_to").or(`organization_id.is.null,organization_id.eq.${oficina.id}`).order("brand").order("model"),
    supabase.from("custom_parts").select("name, vehicle_category").eq("organization_id", oficina.id).eq("active", true).order("name"),
  ]);
  [c, s, v, p].forEach(falha);
  return { categorias: c.data!, veiculos: v.data!, pecas: p.data!, servicos: s.data!.filter((x) => !x.module || oficina.modules.includes(x.module)) };
}

const PARTES = "part_key, name, position, budget_services(name, description, amount, category_id, position)";
type Linha = { part_key: string; name: string; budget_services: { name: string; description: string; amount: number; category_id: string | null; position: number }[] };

export async function abrirOrcamento({ supabase, oficina }: Ctx, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [b, p, f] = await Promise.all([
    supabase.from("budgets_view").select("*").eq("id", id).eq("organization_id", oficina.id).maybeSingle(),
    supabase.from("budget_parts").select(PARTES).eq("budget_id", id).order("position"),
    supabase.from("budget_photos").select("id, part_key, caption, path").eq("budget_id", id).order("created_at"),
  ]);
  [b, p, f].forEach(falha);
  if (!b.data) return null;
  const linhas = (p.data as unknown as Linha[]).map((l) => ({ key: l.part_key, name: l.name, services: [...l.budget_services].sort((x, y) => x.position - y.position) }));
  const assinadas = f.data!.length ? await supabase.storage.from("fotos").createSignedUrls(f.data!.map((x) => x.path), 7200) : { data: [] };
  const fotos = f.data!.map((x, i) => ({ ...x, url: assinadas.data?.[i]?.signedUrl ?? "" }));
  return { b: b.data, pecas: linhas, fotos };
}
export type Aberto = NonNullable<Awaited<ReturnType<typeof abrirOrcamento>>>;

export function paraEditor(a: Aberto): Dados {
  const { b } = a;
  return {
    client_name: b.client_name, client_phone: b.client_phone, brand: b.brand, model: b.model, year: b.year, color: b.color, plate: b.plate,
    vehicle_category: categoriaDe(b.vehicle_category), notes: b.notes, warranty: b.warranty, valid_until: b.valid_until ?? "",
    discount_type: b.discount_type, discount_value: centavos(b.discount_value),
    parts: a.pecas.map((p) => ({ key: p.key, name: p.name, services: p.services.map((s) => ({ name: s.name, description: s.description, amount: centavos(s.amount), category_id: s.category_id })) })),
  };
}
export function paraDocumento(a: Aberto, oficina: Ctx["oficina"], categorias: CategoriaServico[]): Documento {
  return { oficina, orcamento: a.b as Documento["orcamento"], pecas: a.pecas, categorias, fotos: a.fotos.filter((f) => f.url) };
}
export type ItemLista = { id: string; code: string; status: Status; execution: string | null; client_name: string; brand: string; model: string; plate: string; total: number; updated_at: string; deleted_at: string | null };
export const CAMPOS_LISTA = "id, code, status, execution, client_name, brand, model, plate, total, updated_at, deleted_at";
