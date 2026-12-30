"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { criarConvite, salvarResposta } from "@/app/acoes";
import { mensagemEnvio, MENSAGEM_PADRAO } from "@/lib/orcamento";
import { EnviarLogo } from "./EnviarLogo";
import { Formulario } from "./Formulario";
import { Icone } from "./Icone";

type Chave = "full_name" | "name" | "phone" | "whatsapp" | "address" | "email" | "brand_color" | "budget_prefix" | "share_message" | "default_notes";
type Pergunta = { chave: Chave | "logo" | "equipe"; titulo: string; ajuda: string; exemplo?: string; tipo?: string; longo?: number; obrigatoria?: boolean; max?: number; auto?: string };
const PERGUNTAS: Pergunta[] = [
  { chave: "full_name", titulo: "Como você se chama?", ajuda: "Seu nome aparece para a equipe e no histórico dos orçamentos.", obrigatoria: true, max: 120, auto: "name" },
  { chave: "name", titulo: "Qual é o nome da oficina?", ajuda: "É o nome que o cliente vê em todos os orçamentos.", obrigatoria: true, max: 80, auto: "organization" },
  { chave: "logo", titulo: "Vamos colocar a logo", ajuda: "Ela sai no topo do PDF e na mensagem do WhatsApp. Se já estiver certa, é só continuar." },
  { chave: "phone", titulo: "Qual é o telefone da oficina?", ajuda: "Com DDD. O cliente usa este número para ligar.", exemplo: "(89) 90000-0000", tipo: "tel", max: 30, auto: "tel" },
  { chave: "whatsapp", titulo: "E o WhatsApp?", ajuda: "É para onde o cliente manda dúvidas sobre o orçamento.", exemplo: "(89) 90000-0000", tipo: "tel", max: 30, auto: "tel" },
  { chave: "address", titulo: "Onde fica a oficina?", ajuda: "Rua, número, bairro e cidade. Aparece no PDF e no link do cliente.", exemplo: "Rua, número, bairro, cidade", max: 240, auto: "street-address" },
  { chave: "email", titulo: "A oficina tem e-mail?", ajuda: "Opcional. Se não usar, pode pular.", exemplo: "contato@exemplo.com", tipo: "email", max: 160, auto: "email" },
  { chave: "brand_color", titulo: "Qual cor combina com a oficina?", ajuda: "Ela aparece nos detalhes do PDF." },
  { chave: "budget_prefix", titulo: "Como numerar os orçamentos?", ajuda: "Letras que vêm antes do número. Vale para os próximos orçamentos.", obrigatoria: true, max: 6 },
  { chave: "share_message", titulo: "O que dizer ao cliente no WhatsApp?", ajuda: "Esta mensagem vai junto com o link. O app troca as palavras entre chaves sozinho.", longo: 6, max: 500 },
  { chave: "default_notes", titulo: "Alguma observação em todo orçamento?", ajuda: "Opcional. Por exemplo: prazo, forma de pagamento ou regra da oficina.", exemplo: "Ex.: Prazo contado a partir da aprovação.", longo: 4, max: 1000 },
  { chave: "equipe", titulo: "Convide sua equipe", ajuda: "Gere um link e mande para cada pessoa. Você pode fazer isso depois, em Equipe." },
];
const CORES = ["#D90A12", "#1D4ED8", "#0F766E", "#15803D", "#C2410C", "#7E22CE", "#111827"];

export function CadastroGuiado({ inicial, logo, oficinaId }: { inicial: Record<Chave, string>; logo: string | null; oficinaId: string }) {
  const router = useRouter(), [i, setI] = useState(0), [r, setR] = useState(inicial), [salvo, setSalvo] = useState(inicial), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(""), [fim, setFim] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null), campo = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const p = PERGUNTAS[i], chave = p.chave === "logo" || p.chave === "equipe" ? null : p.chave, valor = chave ? (chave === "share_message" ? r.share_message || MENSAGEM_PADRAO : r[chave]) : "";
  useEffect(() => { if (campo.current && window.matchMedia("(min-width: 768px)").matches) campo.current.focus(); else titulo.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }, [i, fim]);
  const mudar = (v: string) => { if (chave) setR({ ...r, [chave]: v }); setErro(""); };
  const avancar = () => (i === PERGUNTAS.length - 1 ? setFim(true) : setI(i + 1));
  async function continuar(e?: React.FormEvent) {
    e?.preventDefault();
    if (ocupado) return;
    if (chave) {
      const v = (chave === "share_message" && valor.trim() === MENSAGEM_PADRAO ? "" : valor).trim();
      if (p.obrigatoria && !v) return setErro("Preencha para continuar.");
      if (v !== salvo[chave]) {
        setOcupado(true); setErro("");
        const res = await salvarResposta(chave, v).catch(() => ({ erro: "Sem conexão. Tente de novo." }));
        setOcupado(false);
        if (res.erro) return setErro(res.erro);
        setSalvo((s) => ({ ...s, [chave]: v })); setR((s) => ({ ...s, [chave]: v }));
      }
    }
    avancar();
  }
  const sair = () => { router.push("/"); router.refresh(); };
  const exemplo = mensagemEnvio(r.share_message || null, { cliente: "Carlos", numero: `${r.budget_prefix || "ORC"}-0001`, oficina: r.name || "sua oficina", link: "autoorcamentos.vercel.app/orcamento/0001-k7m2xq9p" });
  const previa = p.chave === "share_message" ? (
    <div className="rounded-3xl bg-[#e9e2d8] p-4"><p className="ml-auto w-[92%] whitespace-pre-line break-words rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-3 text-[15px]">{exemplo}</p></div>
  ) : (
    <div className="overflow-hidden rounded-2xl border border-linha bg-white shadow-lg">
      <div className="h-2" style={{ background: r.brand_color }} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt="Logo da oficina" className="h-20 max-w-[60%] object-contain" /> : <span className="grid h-16 w-28 place-items-center rounded-xl bg-fundo text-sm text-apoio">Sua logo</span>}
          <p className="text-right"><span className="block text-xs text-apoio">Orçamento</span><strong className="font-titulo text-2xl">{(r.budget_prefix || "ORC").toUpperCase()}-0001</strong></p></div>
        <div className="mt-4 rounded-r-xl border-l-4 bg-fundo p-4" style={{ borderColor: r.brand_color }}><p className="text-lg font-bold">{r.name || "Nome da oficina"}</p>
          <dl className="mt-1 space-y-0.5 text-sm">{([["Telefone", r.phone], ["WhatsApp", r.whatsapp], ["Endereço", r.address], ["E-mail", r.email]] as const).map(([n, v]) => <div key={n} className={v ? "" : "text-apoio"}><dt className="inline">{n}: </dt><dd className="inline break-words">{v || "a preencher"}</dd></div>)}</dl></div>
        {r.default_notes && <p className="mt-3 whitespace-pre-line text-sm"><strong>Observações: </strong>{r.default_notes}</p>}
      </div>
    </div>
  );
  if (fim) {
    const falta = [!logo && "logo", !salvo.phone && !salvo.whatsapp && "telefone", !salvo.address && "endereço"].filter(Boolean);
    return (
      <main className="grid min-h-dvh place-items-center bg-carvao px-5 text-white"><div className="surgir max-w-md text-center">
        <span className="mx-auto grid size-24 place-items-center rounded-full bg-green-700"><Icone nome="certo" grosso className="size-12" /></span>
        <h1 ref={titulo} tabIndex={-1} className="mt-6 font-titulo text-4xl font-bold outline-none">{falta.length ? "Quase tudo pronto" : "Oficina pronta!"}</h1>
        <p className="mt-3 text-lg text-zinc-200">{falta.length ? `Ainda falta ${falta.join(", ")}. O aviso fica no Início até você completar.` : "Suas informações já vão sair em todos os orçamentos. Para mudar algo, abra o Menu."}</p>
        <button type="button" className="botao mt-8 min-h-13 w-full text-lg" onClick={() => { router.push("/orcamentos/novo"); router.refresh(); }}>Fazer o primeiro orçamento</button>
        <button type="button" className="mt-3 min-h-12 w-full font-semibold" onClick={sair}>Ir para o início</button></div></main>
    );
  }
  return (
    <main className="flex min-h-dvh flex-col bg-fundo">
      <header className="bg-carvao px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white"><div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between"><p className="text-sm">Pergunta {i + 1} de {PERGUNTAS.length}</p><button type="button" className="min-h-11 px-2 font-semibold" onClick={sair}>Terminar depois</button></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#ff4a51] transition-[width] duration-500" style={{ width: `${((i + 1) / PERGUNTAS.length) * 100}%` }} /></div></div></header>
      <div className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-8 px-5 py-7 lg:grid-cols-2 lg:content-center lg:gap-14">
        <div key={p.chave} className="surgir">
          <h1 ref={titulo} tabIndex={-1} id="pergunta" className="font-titulo text-3xl font-bold leading-tight outline-none md:text-4xl">{p.titulo}</h1><p className="mt-2 text-lg text-apoio">{p.ajuda}</p>
          <form className="mt-6" onSubmit={continuar} noValidate>
            {p.chave === "logo" ? <EnviarLogo oficinaId={oficinaId} atual={logo} /> : p.chave === "equipe" ? null : chave === "brand_color" ? (
              <div className="flex flex-wrap items-center gap-3" role="group" aria-labelledby="pergunta">{CORES.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={r.brand_color.toUpperCase() === c.toUpperCase()} onClick={() => mudar(c)} className={`size-13 rounded-full border-4 border-white ${r.brand_color.toUpperCase() === c.toUpperCase() ? "ring-3 ring-tinta" : "ring-1 ring-linha"}`} style={{ background: c }} />)}
                <label className="flex min-h-13 items-center gap-2 text-sm font-semibold"><input type="color" value={r.brand_color} onChange={(e) => mudar(e.target.value)} className="size-13 rounded-xl" />Outra cor</label></div>
            ) : p.longo ? <textarea ref={campo} aria-labelledby="pergunta" className="campo py-3 text-lg" rows={p.longo} maxLength={p.max} placeholder={p.exemplo} value={valor} onChange={(e) => mudar(e.target.value)} />
              : <input ref={campo} aria-labelledby="pergunta" className={`campo min-h-14 text-xl ${chave === "budget_prefix" ? "uppercase" : ""}`} type={p.tipo ?? "text"} autoComplete={p.auto ?? "off"} maxLength={p.max} placeholder={p.exemplo} value={valor} onChange={(e) => mudar(e.target.value)} />}
            {chave === "whatsapp" && r.phone && r.whatsapp !== r.phone && <button type="button" className="botao-claro mt-3" onClick={() => mudar(r.phone)}>É o mesmo do telefone</button>}
            {chave === "share_message" && valor !== MENSAGEM_PADRAO && <button type="button" className="mt-2 min-h-11 text-sm font-semibold underline" onClick={() => mudar("")}>Voltar para a mensagem padrão</button>}
            <p aria-live="assertive" className="mt-3 font-medium text-marca-escura empty:hidden">{erro}</p>
            {p.chave !== "equipe" && <button className="sr-only" tabIndex={-1} aria-hidden>Continuar</button>}
          </form>
          {p.chave === "equipe" && <Formulario acao={criarConvite} botao="Gerar link de convite" claro>
            <div className="grid grid-cols-2 gap-4"><label><span className="rotulo">Perfil</span><select name="papel" className="campo"><option value="employee">Funcionário</option><option value="manager">Gerente</option></select></label>
              <label><span className="rotulo">Quantas pessoas</span><input name="pessoas" type="number" inputMode="numeric" min={1} max={50} defaultValue={1} required className="campo" /></label></div><input type="hidden" name="dias" value="7" /></Formulario>}
        </div>
        {p.chave !== "equipe" && <aside aria-label="Prévia"><p className="mb-2 text-sm font-medium text-apoio">{p.chave === "share_message" ? "O cliente vai receber assim" : "Assim vai sair no orçamento"}</p>{previa}</aside>}
      </div>
      <footer className="sticky bottom-0 border-t border-linha bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4"><div className="mx-auto flex max-w-5xl gap-3">
        {i > 0 && <button type="button" className="botao-claro min-h-13 px-5" onClick={() => { setErro(""); setI(i - 1); }}>Voltar</button>}
        {!p.obrigatoria && chave && chave !== "brand_color" && !r[chave] && chave !== "share_message" && <button type="button" className="botao-claro min-h-13 px-5" onClick={() => { setErro(""); avancar(); }}>Pular</button>}
        <button type="button" className="botao min-h-13 flex-1 text-lg" disabled={ocupado} onClick={() => void continuar()}>{ocupado ? "Salvando…" : i === PERGUNTAS.length - 1 ? "Concluir" : "Continuar"}</button></div></footer>
    </main>
  );
}
