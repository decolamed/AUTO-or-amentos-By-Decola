import Link from "next/link";
import { contexto, urlLogo } from "@/lib/contexto";

export default async function Inicio() {
  const { usuario, oficina, gerente } = await contexto();
  const logo = urlLogo(oficina.logo_path);
  const passos = [
    { feito: !!logo, texto: "Adicionar a logo da oficina", href: "/configuracoes" },
    { feito: !!(oficina.phone || oficina.whatsapp), texto: "Informar telefone ou WhatsApp", href: "/configuracoes" },
    { feito: !!oficina.address, texto: "Informar o endereço", href: "/configuracoes" },
  ];
  const faltam = passos.filter((p) => !p.feito);
  return (
    <>
      <section className="flex flex-col items-center gap-5 rounded-2xl bg-grafite p-6 text-white sm:flex-row sm:justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt={`Logo da ${oficina.name}`} className="max-h-36 max-w-full object-contain sm:order-2 sm:max-w-60" />}
        <div className="text-center sm:text-left">
          <h1 className="font-titulo text-3xl font-bold">Olá, {usuario.nome.split(" ")[0]}!</h1>
          <p className="mt-1 text-zinc-300">{oficina.name}</p>
        </div>
      </section>
      <section className="cartao">
        <h2 className="titulo">Orçamentos</h2>
        <p className="mt-1">A criação de orçamentos entra na próxima etapa. Por enquanto, deixe a oficina e a equipe prontas.</p>
      </section>
      {gerente && faltam.length > 0 && (
        <section className="cartao">
          <h2 className="titulo mb-2">Falta configurar</h2>
          <ul className="divide-y divide-linha">
            {faltam.map((p) => <li key={p.texto}><Link href={p.href} className="flex min-h-12 items-center justify-between font-medium">{p.texto}<span aria-hidden>→</span></Link></li>)}
          </ul>
        </section>
      )}
      <Link href="/equipe" className="cartao flex items-center justify-between font-semibold hover:border-apoio">
        {gerente ? "Convidar funcionários" : "Ver a equipe"}<span aria-hidden>→</span>
      </Link>
    </>
  );
}
