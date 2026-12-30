"use client";
import { useState } from "react";
import { lerValor, numero, reais, SEM_CATEGORIA, subtotalPeca, type CategoriaServico, type Peca, type Servico, type ServicoCatalogo } from "@/lib/orcamento";
import { Dialogo } from "./Dialogo";
import { Cor } from "./Partes";

export function CampoValor({ valor, mudar, rotulo, className = "", sufixo }: { valor: number; mudar: (c: number) => void; rotulo: string; className?: string; sufixo?: string }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <span className={`relative block ${className}`}>
      {!sufixo && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-apoio">R$</span>}
      <input className={`campo text-right tabular-nums ${sufixo ? "pr-9" : "pl-10"}`} inputMode="decimal" aria-label={rotulo} value={texto ?? numero(valor)}
        onFocus={(e) => { setTexto(valor ? numero(valor) : ""); const alvo = e.target; setTimeout(() => alvo.select(), 0); }}
        onChange={(e) => { setTexto(e.target.value); mudar(lerValor(e.target.value)); }} onBlur={() => setTexto(null)} />
      {sufixo && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-apoio">{sufixo}</span>}
    </span>
  );
}

type Props = { peca: Peca; catalogo: ServicoCatalogo[]; categorias: CategoriaServico[]; mudar: (p: Peca) => void; remover: () => void; aoFechar: () => void; fotos: React.ReactNode };
export function ServicosPeca({ peca, catalogo, categorias, mudar, remover, aoFechar, fotos }: Props) {
  const [novo, setNovo] = useState<{ nome: string; cat: string; valor: number } | null>(null), [erro, setErro] = useState("");
  const cat = new Map(categorias.map((c) => [c.id, c])), igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const linhas = [...catalogo.map((s) => ({ name: s.name, description: s.description ?? "", category_id: s.category_id })),
    ...peca.services.filter((s) => !catalogo.some((c) => igual(c.name, s.name))).map((s) => ({ name: s.name, description: "", category_id: s.category_id }))];
  const trocar = (nome: string, mud: Partial<Servico>) => mudar({ ...peca, services: peca.services.map((s) => (igual(s.name, nome) ? { ...s, ...mud } : s)) });
  function adicionar() {
    const nome = novo!.nome.trim();
    if (!nome) return setErro("Escreva o nome do serviço.");
    if (peca.services.some((s) => igual(s.name, nome))) return setErro("Este serviço já está na peça.");
    const existente = catalogo.find((s) => igual(s.name, nome));
    mudar({ ...peca, services: [...peca.services, { name: existente?.name ?? nome, description: "", amount: novo!.valor, category_id: novo!.cat || existente?.category_id || null }] });
    setNovo(null); setErro("");
  }
  return (
    <Dialogo titulo={peca.name} aoFechar={aoFechar} rodape={<button type="button" className="botao w-full" onClick={aoFechar}>Concluir peça ({reais(subtotalPeca(peca))})</button>}>
      <h3 className="mb-1 font-semibold">Serviços</h3>
      <ul className="divide-y divide-linha">
        {linhas.map((l) => {
          const s = peca.services.find((x) => igual(x.name, l.name)), c = cat.get((s ?? l).category_id ?? "") ?? SEM_CATEGORIA;
          return (
            <li key={l.name} className="py-2">
              <div className="flex items-center gap-3">
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" className="size-5 shrink-0 accent-marca" checked={!!s} onChange={(e) => mudar({ ...peca, services: e.target.checked ? [...peca.services, { ...l, amount: 0 }] : peca.services.filter((x) => !igual(x.name, l.name)) })} />
                  <span><span className={s ? "font-semibold" : ""}>{l.name}</span><span className="flex items-center gap-1.5 text-xs text-apoio"><Cor cor={c.color} /><span className="wrap-anywhere">{c.name}</span></span></span>
                </label>
                {s && <CampoValor className="w-32 shrink-0 sm:w-36" rotulo={`Valor de ${l.name}`} valor={s.amount} mudar={(v) => trocar(l.name, { amount: v })} />}
              </div>
              {s && <input className="campo mt-1 text-sm" maxLength={300} placeholder="Descrição (opcional)" aria-label={`Descrição de ${l.name}`} value={s.description} onChange={(e) => trocar(l.name, { description: e.target.value })} />}
            </li>
          );
        })}
      </ul>
      {novo ? (
        <div className="mt-3 space-y-3 rounded-xl bg-fundo p-4">
          <label className="block"><span className="rotulo">Nome do serviço</span><input className="campo" maxLength={80} autoFocus value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="rotulo">Categoria</span><select className="campo" value={novo.cat} onChange={(e) => setNovo({ ...novo, cat: e.target.value })}><option value="">Sem categoria</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <div><span className="rotulo">Valor</span><CampoValor rotulo="Valor do novo serviço" valor={novo.valor} mudar={(v) => setNovo({ ...novo, valor: v })} /></div>
          </div>
          {erro && <p className="text-sm font-medium text-marca-escura">{erro}</p>}
          <div className="flex gap-2"><button type="button" className="botao" onClick={adicionar}>Adicionar</button><button type="button" className="botao-claro min-h-12" onClick={() => { setNovo(null); setErro(""); }}>Cancelar</button></div>
        </div>
      ) : <button type="button" className="mt-2 min-h-12 font-semibold text-marca-escura" onClick={() => setNovo({ nome: "", cat: categorias[0]?.id ?? "", valor: 0 })}>+ Adicionar outro serviço</button>}
      <h3 className="mb-2 mt-5 font-semibold">Fotos da peça</h3>
      {fotos}
      <button type="button" className="botao-claro mt-6 w-full" onClick={remover}>Tirar esta peça do orçamento</button>
    </Dialogo>
  );
}
