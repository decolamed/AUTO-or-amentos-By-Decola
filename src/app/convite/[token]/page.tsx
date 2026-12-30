import Link from "next/link";
import { aceitarConvite, sair } from "../../acoes";
import { Entrada } from "@/components/Entrada";
import { Formulario } from "@/components/Formulario";
import { NOME_PAPEL, urlLogo, type Papel } from "@/lib/contexto";
import { supabaseServidor } from "@/lib/supabase/server";

export const metadata = { title: "Convite" };

export default async function Pagina({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await supabaseServidor();
  const [{ data }, { data: { user } }] = await Promise.all([
    supabase.rpc("preview_invitation", { p_token: token }), supabase.auth.getUser(),
  ]);
  const convite = (data as { organization_name: string; logo_path: string | null; role: Papel }[] | null)?.[0];
  if (!convite) {
    return (
      <Entrada titulo="Convite indisponível">
        <p className="mb-5">Este link venceu, foi cancelado ou já foi usado. Peça outro ao gerente da oficina.</p>
        <Link className="botao w-full" href="/">Ir para o início</Link>
      </Entrada>
    );
  }
  const logo = urlLogo(convite.logo_path);
  return (
    <Entrada titulo={`Entrar na ${convite.organization_name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo && <img src={logo} alt="" className="mx-auto mb-5 max-h-32 object-contain" />}
      <p className="mb-5">Você foi convidado como <strong>{NOME_PAPEL[convite.role].toLowerCase()}</strong>.</p>
      {user ? (
        <>
          <Formulario acao={aceitarConvite} botao="Entrar na oficina"><input type="hidden" name="convite" value={token} /></Formulario>
          <form action={sair} className="mt-5 text-center text-sm">
            <p>Conectado como {user.email}.</p>
            <button className="min-h-11 font-semibold text-marca-escura underline">Sair desta conta</button>
          </form>
        </>
      ) : (
        <div className="space-y-3">
          <Link className="botao w-full" href={`/cadastro?convite=${token}`}>Criar conta</Link>
          <Link className="botao-claro w-full" href={`/entrar?convite=${token}`}>Já tenho conta</Link>
        </div>
      )}
    </Entrada>
  );
}
