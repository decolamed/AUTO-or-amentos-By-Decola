import { criarConvite, mudarPapel, removerMembro, revogarConvite } from "@/app/acoes";
import { Formulario } from "@/components/Formulario";
import { contexto, NOME_PAPEL, type Papel } from "@/lib/contexto";

export const metadata = { title: "Equipe" };
const data = (d: string) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export default async function Equipe() {
  const { supabase, oficina, usuario, gerente } = await contexto();
  const [membros, convites] = await Promise.all([
    supabase.from("organization_members").select("user_id, role, profiles(full_name)").eq("organization_id", oficina.id).order("created_at"),
    gerente ? supabase.from("invitations").select("id, role, max_uses, uses, expires_at").eq("organization_id", oficina.id)
      .is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }) : null,
  ]);
  if (membros.error || convites?.error) throw new Error("Não foi possível carregar a equipe.");
  const ativos = (convites?.data ?? []).filter((c) => c.uses < c.max_uses);
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="font-titulo text-3xl font-bold">Equipe</h1>
      <section className="cartao">
        <ul className="divide-y divide-linha">
          {membros.data.map((m) => {
            const nome = (m.profiles as unknown as { full_name: string } | null)?.full_name || "Sem nome";
            const papel = m.role as Papel, eu = m.user_id === usuario.id;
            return (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div><p className="font-semibold">{nome}{eu && " (você)"}</p><p className="text-sm text-apoio">{NOME_PAPEL[papel]}</p></div>
                {gerente && !eu && (
                  <div className="flex flex-wrap gap-2">
                    <Formulario className="" claro acao={mudarPapel} botao={papel === "manager" ? "Tornar funcionário" : "Tornar gerente"}
                      confirmar={papel === "manager" ? { titulo: "Tirar o acesso de gerente?", texto: `${nome} continua na equipe como funcionário.`, acao: "Tirar acesso", icone: "equipe" } : { titulo: `Tornar ${nome} gerente?`, texto: "Essa pessoa poderá mudar as configurações e a equipe.", acao: "Tornar gerente", icone: "equipe" }}>
                      <input type="hidden" name="id" value={m.user_id} />
                      <input type="hidden" name="papel" value={papel === "manager" ? "employee" : "manager"} />
                    </Formulario>
                    <Formulario className="" claro acao={removerMembro} botao="Remover" confirmar={{ titulo: `Remover ${nome}?`, texto: "Essa pessoa perde o acesso à oficina.", acao: "Remover da oficina", perigo: true }}>
                      <input type="hidden" name="id" value={m.user_id} />
                    </Formulario>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {gerente && (
        <>
          <section className="cartao">
            <h2 className="titulo mb-4">Convidar pessoas</h2>
            <Formulario acao={criarConvite} botao="Gerar link de convite">
              <div className="grid gap-4 sm:grid-cols-3">
                <label><span className="rotulo">Perfil</span>
                  <select name="papel" className="campo"><option value="employee">Funcionário</option><option value="manager">Gerente</option></select></label>
                <label><span className="rotulo">Validade</span>
                  <select name="dias" className="campo" defaultValue="7"><option value="1">1 dia</option><option value="7">7 dias</option><option value="30">30 dias</option></select></label>
                <label><span className="rotulo">Quantas pessoas</span>
                  <input name="pessoas" type="number" inputMode="numeric" min={1} max={50} defaultValue={1} required className="campo" /></label>
              </div>
              <p className="text-sm text-apoio">Convite de gerente sempre vale para uma pessoa só.</p>
            </Formulario>
          </section>
          {ativos.length > 0 && (
            <section className="cartao">
              <h2 className="titulo mb-2">Convites ativos</h2>
              <ul className="divide-y divide-linha">
                {ativos.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p className="font-medium">{NOME_PAPEL[c.role as Papel]}</p>
                      <p className="text-sm text-apoio">Usado {c.uses} de {c.max_uses}. Vale até {data(c.expires_at)}.</p></div>
                    <Formulario className="" claro acao={revogarConvite} botao="Cancelar convite" confirmar={{ titulo: "Cancelar este convite?", texto: "O link deixa de funcionar.", acao: "Cancelar convite", perigo: true }}>
                      <input type="hidden" name="id" value={c.id} />
                    </Formulario>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
