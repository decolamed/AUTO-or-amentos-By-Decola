"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Catalogo } from "@/lib/dados";
import { confirmar } from "./Confirmacao";
import { coresDasPecas, daquiA, DIAS_VALIDADE, legenda, reais, subtotalPeca, totais, type Dados, type Peca } from "@/lib/orcamento";
import { descartar, emEdicao, enviar, guardar, ler, type Rascunho } from "@/lib/rascunhos";
import { supabaseNavegador } from "@/lib/supabase/client";
import { pecasDaCategoria } from "@/lib/veiculos/geometria";
import { nomePeca, type Categoria } from "@/lib/veiculos/tipos";
import { EscolherVeiculo } from "./EscolherVeiculo";
import { Fotos, type Foto } from "./Fotos";
import { MapaVeiculo } from "./MapaVeiculo";
import { OpcoesDesenho } from "./Miniatura";
import { Legenda } from "./Partes";
import { CampoValor, ServicosPeca } from "./ServicosPeca";
import { Veiculo2D } from "./Veiculo2D";

type Situacao = { tipo: "novo" | "salvo" | "salvando" | "pendente" | "offline" } | { tipo: "erro"; mensagem: string; login?: boolean } | { tipo: "conflito"; version: number };
type Props = { id: string; org: string; inicial: Dados; version: number; code: string; fotos: Foto[]; catalogo: Catalogo };
const PASSOS = ["Cliente e veículo", "Peças e serviços", "Revisão"];

export function Editor({ id, org, inicial, version, code, fotos: fotosIniciais, catalogo }: Props) {
  const router = useRouter();
  const [dados, setDados] = useState(inicial), [passo, setPasso] = useState(0), [situacao, setSituacao] = useState<Situacao>({ tipo: version ? "salvo" : "novo" });
  const [codigo, setCodigo] = useState(code), [fotos, setFotos] = useState(fotosIniciais), [veiculos, setVeiculos] = useState(catalogo.veiculos);
  const [aberta, setAberta] = useState<string | null>(null), [escolhendo, setEscolhendo] = useState(false), [extra, setExtra] = useState(""), [aviso, setAviso] = useState(""), [recuperado, setRecuperado] = useState(false);
  const atual = useRef(inicial), versao = useRef(version), cod = useRef(code), save = useRef(""), sujo = useRef(false), fila = useRef<Promise<Situacao> | null>(null), relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), conflito = useRef<number | null>(null);

  const rascunho = useCallback((): Rascunho => ({ id, org, dados: atual.current, version: versao.current, code: cod.current, save: save.current, conflito: conflito.current ?? undefined, em: Date.now() }), [id, org]);

  const salvar = useCallback((): Promise<Situacao> => {
    clearTimeout(relogio.current);
    if (fila.current) return fila.current;
    const laco = async (): Promise<Situacao> => {
      while (sujo.current) {
        if (conflito.current) return { tipo: "conflito", version: conflito.current };
        setSituacao({ tipo: "salvando" });
        const r = rascunho(), res = await enviar(r);
        if (res.tipo === "salvo") {
          const nova = versao.current === 0;
          versao.current = res.version; cod.current = res.code; setCodigo(res.code);
          if (save.current === r.save) { sujo.current = false; descartar(org, id); } else guardar(rascunho());
          if (nova) window.history.replaceState(null, "", `/orcamentos/${id}/editar`);
        } else if (res.tipo === "conflito") { conflito.current = res.version; guardar(rascunho()); return { tipo: "conflito", version: res.version }; }
        else return res;
      }
      return { tipo: versao.current ? "salvo" : "novo" };
    };
    const p = laco().then((s) => { fila.current = null; setSituacao(s); return s; });
    fila.current = p;
    return p;
  }, [id, org, rascunho]);

  const mudar = useCallback((m: Partial<Dados> | ((d: Dados) => Dados)) => {
    const d = typeof m === "function" ? m(atual.current) : { ...atual.current, ...m };
    atual.current = d; setDados(d); sujo.current = true; save.current = crypto.randomUUID();
    if (!guardar(rascunho())) setAviso("Este aparelho não está guardando cópias locais. Mantenha a internet ligada.");
    if (!conflito.current) setSituacao((s) => (s.tipo === "offline" ? s : { tipo: "pendente" }));
    clearTimeout(relogio.current); relogio.current = setTimeout(() => void salvar(), 1200);
  }, [rascunho, salvar]);

  useEffect(() => {
    emEdicao.add(id);
    const local = ler(org, id);
    if (local) {
      atual.current = local.dados; versao.current = local.version; cod.current = local.code; save.current = local.save; conflito.current = local.conflito ?? null; sujo.current = true;
      setDados(local.dados); setCodigo(local.code); setRecuperado(true); void salvar();
    }
    const voltou = () => { if (sujo.current) void salvar(); };
    const saindo = () => { if (document.visibilityState === "hidden" && sujo.current) void salvar(); };
    const repetir = setInterval(() => { if (sujo.current && !conflito.current) void salvar(); }, 20000);
    window.addEventListener("online", voltou); document.addEventListener("visibilitychange", saindo);
    return () => { emEdicao.delete(id); clearInterval(repetir); clearTimeout(relogio.current); if (sujo.current) void salvar(); window.removeEventListener("online", voltou); document.removeEventListener("visibilitychange", saindo); };
  }, [id, org, salvar]);

  const cores = useMemo(() => coresDasPecas(dados.parts, catalogo.categorias), [dados.parts, catalogo.categorias]);
  const t = totais(dados), pecaAberta = aberta ? dados.parts.find((p) => p.key === aberta) ?? { key: aberta, name: nomePeca(aberta), services: [] } : null;
  const trocarPeca = (p: Peca) => mudar((d) => ({ ...d, parts: d.parts.some((x) => x.key === p.key) ? d.parts.map((x) => (x.key === p.key ? p : x)) : [...d.parts, p] }));
  const tirarPeca = (k: string) => mudar((d) => ({ ...d, parts: d.parts.filter((p) => p.key !== k) }));
  const fecharPeca = () => { if (dados.parts.find((p) => p.key === aberta)?.services.length === 0) tirarPeca(aberta!); setAberta(null); };
  const ir = (n: number) => { setPasso(n); setAviso(""); window.scrollTo({ top: 0 }); };
  const listaPecas = useMemo(() => pecasDaCategoria(dados.vehicle_category), [dados.vehicle_category]);

  async function trocarCategoria(c: Categoria) {
    const validas = new Set(pecasDaCategoria(c)), fora = dados.parts.filter((p) => !p.key.startsWith("x_") && !validas.has(p.key));
    if (fora.length && !(await confirmar({ titulo: "Trocar o desenho?", texto: `O novo não tem: ${fora.map((p) => p.name).join(", ")}. Os serviços continuam no orçamento, mas não aparecem no desenho.`, acao: "Trocar desenho", icone: "carro" }))) return false;
    mudar({ vehicle_category: c }); return true;
  }
  async function escolherVeiculo(v: { brand: string; model: string; category: Categoria }, novo?: boolean) {
    if (v.category !== dados.vehicle_category && !(await trocarCategoria(v.category))) return;
    mudar({ brand: v.brand, model: v.model }); setEscolhendo(false);
    if (novo) {
      setVeiculos((l) => [...l, { id: crypto.randomUUID(), ...v, year_from: null, year_to: null }]);
      void supabaseNavegador().from("vehicles_catalog").insert({ organization_id: org, ...v }).then(() => undefined, () => undefined);
    }
  }
  function abrirExtra(nome: string) {
    const n = nome.trim().slice(0, 80); if (!n) return;
    const existente = dados.parts.find((p) => p.name.toLowerCase() === n.toLowerCase());
    const chave = existente?.key ?? `x_${n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 50) || "peca"}`;
    if (!existente) trocarPeca({ key: chave, name: n, services: [] });
    setExtra(""); setAberta(chave);
  }
  async function resolver(manter: boolean) {
    if (situacao.tipo !== "conflito") return;
    if (!manter) { sujo.current = false; descartar(org, id); window.location.assign(`/orcamentos/${id}`); return; }
    versao.current = situacao.version; conflito.current = null; save.current = crypto.randomUUID(); guardar(rascunho()); await salvar();
  }
  async function concluir() {
    if (!dados.client_name.trim() || !dados.client_phone.trim()) { ir(0); setAviso("Preencha o nome e o telefone do cliente."); return; }
    if (!dados.parts.some((p) => p.services.length)) { ir(1); setAviso("Adicione pelo menos um serviço."); return; }
    const s = await salvar();
    if (s.tipo === "salvo") { router.push(`/orcamentos/${id}`); router.refresh(); }
    else if (s.tipo === "offline") setAviso("Sem internet. O orçamento está guardado neste aparelho e será enviado quando a conexão voltar.");
  }
  const fotosDe = (peca: string | null) => <Fotos orcamento={id} org={org} peca={peca} pecas={dados.parts} fotos={fotos} mudar={setFotos} antes={async () => {
    if (!versao.current && !sujo.current) mudar({});
    const s = await salvar(); return s.tipo === "salvo" ? null : s.tipo === "offline" ? "As fotos precisam de internet. Tente de novo quando a conexão voltar." : "Salve o orçamento antes de enviar fotos.";
  }} />;
  const campo = (k: "client_name" | "client_phone" | "brand" | "model" | "year" | "color" | "plate", rotulo: string, op: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block"><span className="rotulo">{rotulo}</span><input className="campo" value={dados[k]} onChange={(e) => mudar({ [k]: e.target.value })} {...op} /></label>
  );
  const textoSituacao = { novo: "Começa a salvar quando você digitar", salvo: "Tudo salvo", salvando: "Salvando…", pendente: "Salvando…", offline: "Sem internet: guardado neste aparelho", erro: "Não salvou", conflito: "Precisa da sua decisão" }[situacao.tipo];

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between gap-3"><h1 className="font-titulo text-3xl font-bold">{codigo || "Novo orçamento"}</h1>
        <p role="status" className={`text-right text-sm font-medium ${situacao.tipo === "erro" || situacao.tipo === "conflito" ? "text-marca-escura" : situacao.tipo === "offline" ? "text-amber-800" : "text-apoio"}`}>{textoSituacao}</p></div>
      <ol className="grid grid-cols-3 gap-2">{PASSOS.map((n, i) => (
        <li key={n}><button type="button" aria-current={passo === i ? "step" : undefined} onClick={() => ir(i)} className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-xl border px-1 text-center text-xs font-semibold leading-tight ${passo === i ? "border-marca bg-white text-marca-escura" : "border-linha bg-white"}`}>
          <span className={`grid size-6 place-items-center rounded-full text-xs ${passo === i ? "bg-marca text-white" : "bg-zinc-200"}`}>{i + 1}</span>{n}</button></li>))}</ol>
      {situacao.tipo === "conflito" && (
        <div className="aviso space-y-3"><p className="font-semibold">Outra pessoa alterou este orçamento enquanto você editava.</p><p>Nada foi apagado. Escolha qual versão deve ficar.</p>
          <div className="flex flex-wrap gap-2"><button type="button" className="botao-claro" onClick={async () => { if (await confirmar({ titulo: "Descartar suas alterações?", texto: "Você passa a ver a versão salva pela equipe.", acao: "Descartar as minhas", perigo: true })) void resolver(false); }}>Ver a versão da equipe</button><button type="button" className="botao-claro" onClick={async () => { if (await confirmar({ titulo: "Manter a sua versão?", texto: "Ela vai substituir a que a equipe salvou.", acao: "Manter a minha", icone: "orcamentos" })) void resolver(true); }}>Manter a minha</button></div></div>
      )}
      {situacao.tipo === "erro" && <div className="aviso space-y-2"><p>{situacao.mensagem}</p>{situacao.login ? <a className="botao-claro" href="/entrar">Entrar de novo</a> : <button type="button" className="botao-claro" onClick={() => void salvar()}>Tentar de novo</button>}</div>}
      {recuperado && situacao.tipo !== "conflito" && <p className="aviso">Recuperamos alterações que estavam guardadas neste aparelho.</p>}
      {aviso && <p role="alert" className="aviso font-medium">{aviso}</p>}

      {passo === 0 && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <section className="cartao space-y-4"><h2 className="titulo">Cliente</h2>
            {campo("client_name", "Nome do cliente", { maxLength: 120, autoComplete: "off", required: true })}
            {campo("client_phone", "Telefone", { type: "tel", maxLength: 30, autoComplete: "off", placeholder: "(00) 00000-0000", required: true })}</section>
          <section className="cartao space-y-4"><h2 className="titulo">Veículo</h2>
            <button type="button" className="flex w-full items-center gap-4 rounded-2xl border border-[#8b909b] p-3 text-left" onClick={() => setEscolhendo(true)}>
              <Veiculo2D categoria={dados.vehicle_category} vista="esquerda" cores={cores} className="h-16 w-32 shrink-0" />
              <span><span className="block font-semibold">{[dados.brand, dados.model].filter(Boolean).join(" ") || "Selecionar veículo"}</span><span className="text-sm text-apoio">{dados.model ? "Toque para trocar" : "Busque por marca ou modelo"}</span></span></button>
            <div className="grid grid-cols-2 gap-4">
              {campo("brand", "Marca", { maxLength: 40 })}{campo("model", "Modelo", { maxLength: 60 })}
              {campo("year", "Ano", { maxLength: 9, inputMode: "numeric" })}{campo("color", "Cor", { maxLength: 40 })}
              {campo("plate", "Placa", { maxLength: 10, autoCapitalize: "characters", style: { textTransform: "uppercase" } })}
              <label><span className="rotulo">Desenho</span><select className="campo" value={dados.vehicle_category} onChange={(e) => trocarCategoria(e.target.value as Categoria)}><OpcoesDesenho /></select></label>
            </div></section>
        </div>
      )}
      {passo === 1 && (
        <div className={`grid items-start gap-5 ${dados.parts.length ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}`}>
          <section className="cartao space-y-4">
            <MapaVeiculo categoria={dados.vehicle_category} cores={cores} selecionada={aberta} aoTocar={setAberta} />
            <Legenda itens={legenda(dados.parts, catalogo.categorias)} />
            <label className="block"><span className="rotulo">Ou escolha pelo nome</span><select className="campo" value="" onChange={(e) => e.target.value && setAberta(e.target.value)}><option value="">Peças deste veículo</option>{listaPecas.map((k) => [k, nomePeca(k)]).sort((a, b) => a[1].localeCompare(b[1], "pt-BR")).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); abrirExtra(extra); }}>
              <label className="flex-1"><span className="rotulo">Outra peça ou serviço geral</span><input className="campo" list="pecas-oficina" maxLength={80} placeholder="Ex.: Para-barro" value={extra} onChange={(e) => setExtra(e.target.value)} /></label>
              <datalist id="pecas-oficina">{catalogo.pecas.filter((p) => !p.vehicle_category || p.vehicle_category === dados.vehicle_category).map((p) => <option key={p.name} value={p.name} />)}</datalist>
              <button className="botao-claro min-h-12" disabled={!extra.trim()}>Adicionar</button></form>
          </section>
          {dados.parts.length > 0 && <section className="cartao"><h2 className="titulo mb-2">Peças no orçamento</h2><ul className="divide-y divide-linha">{dados.parts.map((p) => (
            <li key={p.key}><button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setAberta(p.key)}><span><span className="block font-semibold">{p.name}</span><span className="text-sm text-apoio">{p.services.map((s) => s.name).join(", ") || "Sem serviço"}</span></span><span className="whitespace-nowrap font-medium tabular-nums">{reais(subtotalPeca(p))}</span></button></li>))}</ul></section>}
        </div>
      )}
      {passo === 2 && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className="cartao space-y-4"><h2 className="titulo">Valores</h2>
            {!dados.parts.length && <p className="text-apoio">Nenhum serviço adicionado ainda.</p>}
            <ul className="divide-y divide-linha">{dados.parts.map((p) => <li key={p.key} className="flex justify-between gap-3 py-2"><span>{p.name}</span><span className="whitespace-nowrap tabular-nums">{reais(subtotalPeca(p))}</span></li>)}</ul>
            <div className="grid grid-cols-2 gap-3"><label><span className="rotulo">Desconto</span><select className="campo" value={dados.discount_type} onChange={(e) => mudar({ discount_type: e.target.value as "fixed" | "percent", discount_value: 0 })}><option value="fixed">Em reais</option><option value="percent">Em porcentagem</option></select></label>
              <div><span className="rotulo">{dados.discount_type === "fixed" ? "Valor do desconto" : "Porcentagem"}</span><CampoValor key={dados.discount_type} rotulo="Desconto" sufixo={dados.discount_type === "percent" ? "%" : undefined} valor={dados.discount_value} mudar={(v) => mudar({ discount_value: dados.discount_type === "percent" ? Math.min(v, 10000) : v })} /></div></div>
            <dl className="space-y-2 border-t border-linha pt-4 tabular-nums"><div className="flex justify-between"><dt>Total dos serviços</dt><dd>{reais(t.subtotal)}</dd></div>{t.desconto > 0 && <div className="flex justify-between"><dt>Desconto</dt><dd>- {reais(t.desconto)}</dd></div>}<div className="flex items-baseline justify-between font-bold"><dt className="text-lg">Valor total</dt><dd className="text-2xl text-marca">{reais(t.total)}</dd></div></dl></section>
          <section className="cartao space-y-4"><h2 className="titulo">Informações opcionais</h2>
            <div><label className="block"><span className="rotulo">Válido até</span><input type="date" className="campo" value={dados.valid_until} onChange={(e) => mudar({ valid_until: e.target.value })} /></label>
              <div className="mt-2 flex flex-wrap gap-2">{[10, 15, 30].map((n) => <button key={n} type="button" className="botao-claro" onClick={() => { mudar({ valid_until: daquiA(n) }); }}>{n} dias</button>)}</div>
              {!dados.valid_until && <p className="mt-2 text-sm text-apoio">Sem data escolhida, vale por {DIAS_VALIDADE} dias a partir do envio.</p>}</div>
            <label className="block"><span className="rotulo">Garantia</span><input className="campo" maxLength={500} value={dados.warranty} onChange={(e) => mudar({ warranty: e.target.value })} /></label>
            <label className="block"><span className="rotulo">Observações</span><textarea className="campo py-3" rows={4} maxLength={3000} value={dados.notes} onChange={(e) => mudar({ notes: e.target.value })} /></label></section>
          <section className="cartao"><h2 className="titulo mb-3">Fotos gerais do veículo</h2>{fotosDe(null)}</section>
        </div>
      )}
      <div className="flex items-center gap-3">
        {passo > 0 ? <button type="button" className="botao-claro min-h-12" onClick={() => ir(passo - 1)}>Voltar</button> : <Link className="botao-claro min-h-12" href="/orcamentos">Sair</Link>}
        {passo < 2 ? <button type="button" className="botao flex-1" onClick={() => ir(passo + 1)}>Avançar{passo === 1 && ` (${reais(t.total)})`}</button> : <button type="button" className="botao flex-1" onClick={concluir}>Concluir orçamento</button>}
      </div>
      {escolhendo && <EscolherVeiculo veiculos={veiculos} aoFechar={() => setEscolhendo(false)} aoEscolher={escolherVeiculo} />}
      {pecaAberta && <ServicosPeca key={pecaAberta.key} peca={pecaAberta} catalogo={catalogo.servicos} categorias={catalogo.categorias} mudar={trocarPeca} remover={() => { tirarPeca(pecaAberta.key); setAberta(null); }} aoFechar={fecharPeca} fotos={fotosDe(pecaAberta.key)} />}
    </div>
  );
}
