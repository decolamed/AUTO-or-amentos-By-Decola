import { criarOficina, sair } from "../acoes";
import { Entrada } from "@/components/Entrada";
import { Campo, Formulario } from "@/components/Formulario";

export const metadata = { title: "Nova oficina" };

export default function Pagina() {
  return (
    <Entrada titulo="Cadastre sua oficina">
      <p className="mb-5 text-sm text-apoio">Você será o gerente. Se trabalha em uma oficina que já usa o sistema, abra o link de convite enviado pelo gerente.</p>
      <Formulario acao={criarOficina} botao="Criar oficina">
        <Campo rotulo="Nome da oficina" name="nome" required minLength={2} maxLength={80} autoComplete="organization" />
      </Formulario>
      <form action={sair} className="mt-4 text-center"><button className="min-h-11 text-sm font-semibold underline">Sair</button></form>
    </Entrada>
  );
}
