import Link from "next/link";
import { apagarConta, mudarSenha, sairDaOficina, salvarNome, trocarOficina } from "@/app/acoes";
import { Campo, CampoSenha, Formulario } from "@/components/Formulario";
import { BotaoInstalar } from "@/components/Instalar";
import { Sair } from "@/components/Sair";
import { contexto, NOME_PAPEL } from "@/lib/contexto";

export const metadata = { title: "Sua conta" };

export default async function Conta() {
  const { usuario, oficina, oficinas } = await contexto();
  return (
    <div className="max-w-3xl space-y-5">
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
            <li key={o.oficina.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="font-semibold">{o.oficina.name}</p><p className="text-sm text-apoio">{NOME_PAPEL[o.papel]}{o.oficina.id === oficina.id && ", em uso"}</p></div>
              <div className="flex flex-wrap gap-2">
                {o.oficina.id !== oficina.id && <form action={trocarOficina}><input type="hidden" name="id" value={o.oficina.id} /><button className="botao-claro">Usar</button></form>}
                <Formulario className="" claro acao={sairDaOficina} botao="Sair da oficina" confirmar={{ titulo: `Sair da ${o.oficina.name}?`, texto: "Você perde o acesso, e os orçamentos continuam com a equipe. Para voltar, vai precisar de um novo convite.", acao: "Sair da oficina", perigo: true, icone: "sair" }}><input type="hidden" name="id" value={o.oficina.id} /></Formulario>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/nova-oficina" className="botao-claro mt-3">Cadastrar outra oficina</Link>
      </section>
      <section className="cartao"><h2 className="titulo mb-1">Aplicativo</h2><p className="mb-4 text-apoio">Deixe o Auto Orçamentos na tela inicial para abrir com um toque.</p><BotaoInstalar className="botao-claro w-full min-h-12" /></section>
      <Sair />
      <section className="cartao">
        <details>
          <summary className="cursor-pointer font-semibold">Apagar minha conta</summary>
          <div className="mt-4 space-y-4">
            <p className="text-sm">Seu perfil e seu login são apagados para sempre. Os orçamentos continuam na oficina. Se você é o único gerente, coloque antes outra pessoa como gerente, em Equipe.</p>
            <Formulario acao={apagarConta} botao="Apagar minha conta" claro confirmar={{ titulo: "Apagar sua conta para sempre?", texto: "Isso não pode ser desfeito.", acao: "Apagar minha conta", perigo: true }}>
              <CampoSenha rotulo="Digite sua senha para confirmar" name="senha_apagar" />
            </Formulario>
          </div>
        </details>
      </section>
    </div>
  );
}
