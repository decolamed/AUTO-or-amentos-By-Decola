import { redirect } from "next/navigation";
import { CadastroGuiado } from "@/components/CadastroGuiado";
import { contexto, urlLogo } from "@/lib/contexto";

export const metadata = { title: "Cadastro guiado" };
export default async function Pagina() {
  const { usuario, oficina: o, gerente } = await contexto();
  if (!gerente) redirect("/");
  return <CadastroGuiado oficinaId={o.id} logo={urlLogo(o.logo_path)} inicial={{
    full_name: usuario.nome === "Usuário" ? "" : usuario.nome, name: o.name, phone: o.phone ?? "", whatsapp: o.whatsapp ?? "", address: o.address ?? "", email: o.email ?? "",
    brand_color: o.brand_color, budget_prefix: o.budget_prefix, share_message: o.share_message ?? "", default_notes: o.default_notes ?? "",
  }} />;
}
