import Link from "next/link";
import { entrar } from "../acoes";
import { Entrada } from "@/components/Entrada";
import { Campo, CampoSenha, Formulario } from "@/components/Formulario";

export const metadata = { title: "Entrar" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  const { convite } = await searchParams;
  return (
    <Entrada titulo="Acesse sua conta">
      <Formulario acao={entrar} botao="Entrar">
        {convite && <input type="hidden" name="convite" value={convite} />}
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
        <CampoSenha rotulo="Senha" name="senha" />
      </Formulario>
      <p className="mt-5 text-center text-sm">
        Ainda não tem conta?{" "}
        <Link className="font-semibold text-marca-escura underline" href={convite ? `/cadastro?convite=${encodeURIComponent(convite)}` : "/cadastro"}>Criar conta</Link>
      </p>
    </Entrada>
  );
}
