import Link from "next/link";
import { cadastrar } from "../acoes";
import { Entrada } from "@/components/Entrada";
import { Campo, CampoSenha, Formulario } from "@/components/Formulario";

export const metadata = { title: "Criar conta" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  const { convite } = await searchParams;
  return (
    <Entrada titulo="Crie sua conta">
      <Formulario acao={cadastrar} botao="Criar conta">
        {convite && <input type="hidden" name="convite" value={convite} />}
        <Campo rotulo="Seu nome" name="nome" autoComplete="name" required minLength={2} maxLength={120} />
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required dica="Confira bem: é com ele que você entra." />
        <CampoSenha rotulo="Senha" name="senha" nova />
      </Formulario>
      <p className="mt-5 text-center text-sm">
        Já tem conta?{" "}
        <Link className="font-semibold text-marca-escura underline" href={convite ? `/entrar?convite=${encodeURIComponent(convite)}` : "/entrar"}>Entrar</Link>
      </p>
    </Entrada>
  );
}
