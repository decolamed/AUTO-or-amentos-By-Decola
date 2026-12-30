import { categoriaDe, centavos, coresDasPecas, dataBR, legenda, nomeDaPeca, reais, SEM_CATEGORIA, type Documento } from "@/lib/orcamento";
import { MapaVeiculo } from "./MapaVeiculo";
import { Cor, Legenda } from "./Partes";

/** Conteúdo do orçamento, igual para a equipe e para o cliente. */
export function VisaoOrcamento({ doc, semFotos }: { doc: Documento; semFotos?: boolean }) {
  const { orcamento: o, categorias } = doc, pecas = doc.pecas.filter((p) => p.services.length), cat = new Map(categorias.map((c) => [c.id, c]));
  const veiculo = [o.brand, o.model].filter(Boolean).join(" ") || "Veículo não informado";
  const fotos = !semFotos && doc.fotos.length > 0 && (
        <section className="cartao"><h2 className="titulo mb-3">Fotografias</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{doc.fotos.map((f) => {
            const nome = nomeDaPeca(f.part_key, doc.pecas) + (f.caption ? `: ${f.caption}` : "");
            // eslint-disable-next-line @next/next/no-img-element
            return <li key={f.id}><a href={f.url} target="_blank" rel="noopener noreferrer"><img src={f.url} alt={nome} loading="lazy" className="aspect-4/3 w-full rounded-xl bg-zinc-200 object-contain" /></a><p className="mt-1 text-sm">{nome}</p></li>;
          })}</ul></section>
      );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
      <section className="cartao grid gap-4 sm:grid-cols-2">
        <div><h2 className="text-sm font-medium text-apoio">Cliente</h2><p className="text-lg font-semibold">{o.client_name || "Não informado"}</p>{o.client_phone && <p>{o.client_phone}</p>}</div>
        <div><h2 className="text-sm font-medium text-apoio">Veículo</h2><p className="text-lg font-semibold">{veiculo}</p>
          <p>{[o.year, o.color, o.plate].filter(Boolean).join(", ")}</p></div>
      </section>
      <section className="cartao space-y-4">
        <h2 className="titulo">Mapa do veículo</h2>
        <MapaVeiculo categoria={categoriaDe(o.vehicle_category)} cores={coresDasPecas(pecas, categorias)} />
        <Legenda itens={legenda(pecas, categorias)} />
      </section>
      {fotos}
      </div>
      <div className="space-y-5">
      <section className="cartao">
        <h2 className="titulo mb-3">Serviços por peça</h2>
        {!pecas.length && <p className="text-apoio">Nenhum serviço adicionado.</p>}
        <ul className="space-y-4">
          {pecas.map((p) => (
            <li key={p.key}>
              <h3 className="flex justify-between gap-3 rounded-lg bg-fundo px-3 py-2 font-semibold"><span>{p.name}</span><span className="tabular-nums">{reais(p.services.reduce((a, s) => a + centavos(s.amount), 0))}</span></h3>
              <ul className="divide-y divide-linha px-3">
                {p.services.map((s, i) => {
                  const c = cat.get(s.category_id ?? "") ?? SEM_CATEGORIA;
                  return (
                    <li key={i} className="flex justify-between gap-3 py-2.5">
                      <div className="flex gap-2.5"><span className="mt-1"><Cor cor={c.color} /></span><div><p>{s.name}</p><p className="text-sm text-apoio">{c.name}{s.description && `: ${s.description}`}</p></div></div>
                      <span className="whitespace-nowrap tabular-nums">{reais(centavos(s.amount))}</span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-linha pt-4 tabular-nums">
          <div className="flex justify-between"><dt>Total dos serviços</dt><dd>{reais(centavos(o.subtotal))}</dd></div>
          {centavos(o.discount_amount) > 0 && <div className="flex justify-between"><dt>Desconto</dt><dd>- {reais(centavos(o.discount_amount))}</dd></div>}
          <div className="flex items-baseline justify-between font-bold"><dt className="text-lg">Valor total</dt><dd className="text-2xl text-marca">{reais(centavos(o.total))}</dd></div>
        </dl>
      </section>
      {(o.valid_until || o.warranty || o.notes) && (
        <section className="cartao space-y-3">
          {o.valid_until && <div><h2 className="font-semibold">Validade</h2><p>Até {dataBR(o.valid_until)}</p></div>}
          {o.warranty && <div><h2 className="font-semibold">Garantia</h2><p className="whitespace-pre-line">{o.warranty}</p></div>}
          {o.notes && <div><h2 className="font-semibold">Observações</h2><p className="whitespace-pre-line">{o.notes}</p></div>}
        </section>
      )}
      </div>
    </div>
  );
}
