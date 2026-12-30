import { Apresentacao } from "@/components/Apresentacao";
import { CadastroGuiado } from "@/components/CadastroGuiado";
import { Editor } from "@/components/Editor";
import { BarraInferior, MenuLateral } from "@/components/Navegacao";
import { Marca } from "@/components/Marca";
import { VisaoOrcamento } from "@/components/VisaoOrcamento";
import { type Dados, type Documento } from "@/lib/orcamento";
export const dynamic = "force-dynamic";
const cats = [{ id: "a", name: "Funilaria/Pintura", color: "#1D6FE8" }, { id: "b", name: "Reparo", color: "#F5C400" }, { id: "c", name: "Substituição", color: "#E5171F" }];
const L = "/oficinas/edmar-auto-car.png";
const pecas = [{ key: "porta_d_e", name: "Porta dianteira esquerda", services: [{ name: "Pintura", description: "", amount: 1200, category_id: "a" }, { name: "Desamassar", description: "", amount: 100, category_id: "b" }] }, { key: "capo", name: "Capô", services: [{ name: "Pintura", description: "", amount: 350, category_id: "a" }] }];
const doc: Documento = { oficina: { name: "Teste", logo_path: null, phone: null, whatsapp: null, address: null, email: null, extra_info: null, brand_color: "#D90A12" }, orcamento: { code: "ORC-0001", status: "sent", client_name: "Cliente Teste", client_phone: "", brand: "Toyota", model: "Hilux", year: "2021", color: "Branca", plate: "ABC1D23", vehicle_category: "caminhonete", notes: "", warranty: "90 dias", valid_until: "2027-01-10", subtotal: 1650, discount_amount: 0, total: 1650, version: 1, created_at: "2026-12-29T12:00:00Z", answered_at: null }, pecas, categorias: cats, fotos: [] };
const dados: Dados = { client_name: "", client_phone: "", brand: "VW", model: "Gol", year: "", color: "", plate: "", vehicle_category: "hatch_classico", notes: "", warranty: "", valid_until: "", discount_type: "fixed", discount_value: 0, parts: pecas.map((p) => ({ ...p, services: p.services.map((s) => ({ ...s, amount: s.amount * 100 })) })) };
export default async function P({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  if (v === "tour") return <Apresentacao nome="Carlos" oficina="Edmar Auto Car" logo={L} gerente rever />;
  if (v === "guia") return <CadastroGuiado oficinaId="x" logo={L} inicial={{ full_name: "Carlos", name: "Edmar Auto Car", phone: "(89) 99403-5774", whatsapp: "", address: "", email: "", brand_color: "#D90A12", budget_prefix: "ORC", share_message: "", default_notes: "" }} />;
  return <div className="md:flex"><MenuLateral gerente oficina="Edmar Auto Car" nome="Carlos Almeida" papel="Gerente" /><div className="min-w-0 flex-1"><header className="flex items-center justify-between gap-4 bg-carvao px-5 pb-9 pt-4 text-white md:hidden"><Marca /><p>Edmar Auto Car</p></header><div className="relative -mt-5 min-h-dvh rounded-t-3xl bg-fundo md:mt-0 md:rounded-none"><main className="mx-auto max-w-6xl space-y-5 px-5 pb-32 pt-6 md:px-8 md:pt-8">{v === "doc" ? <VisaoOrcamento doc={doc} /> :
    <Editor id="11111111-1111-4111-8111-111111111111" org="22222222-2222-4222-8222-222222222222" inicial={dados} version={3} code="ORC-0001" fotos={[]} catalogo={{ categorias: cats, pecas: [], servicos: [], veiculos: [] }} />}</main></div></div><BarraInferior /></div>;
}
