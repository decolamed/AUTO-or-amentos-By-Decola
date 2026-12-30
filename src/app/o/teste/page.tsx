import { Documentos } from "@/components/Documentos";
import { Editor } from "@/components/Editor";
import { VisaoOrcamento } from "@/components/VisaoOrcamento";
import { dadosVazios, type Documento } from "@/lib/orcamento";
export const dynamic = "force-dynamic";
const cats = [{ id: "a", name: "Funilaria/Pintura", color: "#1D6FE8" }, { id: "b", name: "Reparo", color: "#F5C400" }, { id: "c", name: "Substituição", color: "#E5171F" }];
const doc: Documento = { oficina: { name: "Teste", logo_path: null, phone: "(89) 90000-0000", whatsapp: null, address: null, email: null, extra_info: null, brand_color: "#D90A12" },
  orcamento: { code: "ORC-0001", status: "sent", client_name: "Cliente Teste", client_phone: "", brand: "Toyota", model: "Hilux", year: "2021", color: "Branca", plate: "ABC1D23", vehicle_category: "caminhonete", notes: "", warranty: "90 dias", valid_until: "2027-01-10", subtotal: 1650, discount_amount: 0, total: 1650, version: 1, created_at: "2026-12-29T12:00:00Z", answered_at: null },
  pecas: [{ key: "porta_d_e", name: "Porta dianteira esquerda", services: [{ name: "Pintura", description: "", amount: 1200, category_id: "a" }, { name: "Desamassar", description: "", amount: 100, category_id: "b" }] }, { key: "capo", name: "Capô", services: [{ name: "Pintura", description: "", amount: 350, category_id: "a" }] }, { key: "cacamba_l_e", name: "Lateral da caçamba esquerda", services: [{ name: "Troca", description: "", amount: 0, category_id: "c" }] }], categorias: cats, fotos: [] };
export default async function P({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  return <main className="mx-auto max-w-3xl space-y-5 px-5 py-6">{v === "doc" ? <><VisaoOrcamento doc={doc} /><Documentos doc={doc} logo="/oficinas/edmar-auto-car.png" /></> :
    <Editor id="11111111-1111-4111-8111-111111111111" org="22222222-2222-4222-8222-222222222222" inicial={dadosVazios()} version={0} code="" fotos={[]} catalogo={{ categorias: cats, pecas: [], servicos: [{ id: "1", name: "Pintura", description: null, category_id: "a" }, { id: "2", name: "Desamassar", description: null, category_id: "b" }], veiculos: [{ id: "x", brand: "Toyota", model: "Hilux", category: "caminhonete", year_from: null, year_to: null }, { id: "y", brand: "Volkswagen", model: "Gol", category: "hatch", year_from: null, year_to: null }] }} />}</main>;
}
