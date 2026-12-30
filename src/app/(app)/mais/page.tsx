import Link from "next/link";
import { mudarSenha, sair, salvarNome, trocarOficina } from "@/app/acoes";
import { Campo, CampoSenha, Formulario } from "@/components/Formulario";
import { contexto, NOME_PAPEL } from "@/lib/contexto";

export const metadata = { title: "Mais" };

export default async function Mais() {
  const { usuario, oficina, oficinas } = await contexto();
  return (
    <>
      <h1 className="font-titulo text-3xl font-bold">Sua conta</h1>
      <section className="cartao">
        <p className="mb-4 text-sm text-apoio">{usuario.email}</p>
        <Formulario acao={salvarNome} botao="Salvar nome" claro>
          <Campo rotulo="Seu nome" name="nome" defaultValue={usuario.nome} required minLength={2} maxLength={120} />
        </Formulario>
      </section>
      <section className="cartao">
        <h2 className="titulo mb-4">Trocar senha</h2>
        <Formulario acao={mudarSenha} botao="Trocar senha" claro>
          <CampoSenha rotulo="Senha atual" name="atual" />
          <CampoSenha rotulo="Nova senha" name="nova" nova />
        </Formulario>
      </section>
      <section className="cartao">
        <h2 className="titulo mb-2">Oficinas</h2>
        <ul className="divide-y divide-linha">
          {oficinas.map((o) => (
            <li key={o.oficina.id} className="flex items-center justify-between gap-3 py-3">
              <div><p className="font-semibold">{o.oficina.name}</p><p className="text-sm text-apoio">{NOME_PAPEL[o.papel]}</p></div>
              {o.oficina.id === oficina.id ? <span className="text-sm font-medium">Em uso</span>
                : <form action={trocarOficina}><input type="hidden" name="id" value={o.oficina.id} /><button className="botao-claro">Usar</button></form>}
            </li>
          ))}
        </ul>
        <Link href="/nova-oficina" className="botao-claro mt-3">Cadastrar outra oficina</Link>
      </section>
      <form action={sair}><button className="botao-claro w-full">Sair</button></form>
    </>
  );
}
