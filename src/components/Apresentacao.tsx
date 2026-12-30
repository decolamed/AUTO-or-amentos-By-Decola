"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { concluirApresentacao } from "@/app/acoes";
import { nomePeca } from "@/lib/veiculos/tipos";
import { BotaoInstalar } from "./Instalar";
import { Icone, type NomeIcone } from "./Icone";
import { Veiculo2D } from "./Veiculo2D";

const AZUL = "#1D6FE8", AMARELO = "#F5C400", VERMELHO = "#E5171F", ROXO = "#8B2FE0";
const cartaoClaro = "rounded-2xl bg-white text-tinta shadow-xl";

function Passos() {
  return (
    <ol className="mx-auto w-full max-w-sm space-y-3">
      {([["conta", "Cliente e veículo", "Nome, telefone e o carro"], ["carro", "Peças e serviços", "Toque na peça e diga o valor"], ["certo", "Revisão", "Desconto, validade e fotos"]] as [NomeIcone, string, string][]).map(([i, t, d], n) => (
        <li key={t} className={`surgir flex items-center gap-4 p-4 ${cartaoClaro}`} style={{ animationDelay: `${n * 160}ms` }}>
          <span className="grid size-11 place-items-center rounded-xl bg-marca text-white"><Icone nome={i} /></span><span><span className="block font-semibold">{n + 1}. {t}</span><span className="text-sm text-apoio">{d}</span></span></li>))}
    </ol>
  );
}
function Toque() {
  const [cores, setCores] = useState<Record<string, string[]>>({}), [peca, setPeca] = useState(""), mexeu = useRef(false);
  useEffect(() => {
    const t = [["porta_d_e", AZUL], ["paralama_d_e", AMARELO], ["lanterna_e", VERMELHO]].map(([k, c], i) => setTimeout(() => { if (!mexeu.current) { setCores((x) => ({ ...x, [k]: [c] })); setPeca(k); } }, 700 + i * 900));
    return () => t.forEach(clearTimeout);
  }, []);
  return (
    <div className={`mx-auto w-full max-w-md p-4 ${cartaoClaro}`}>
      <Veiculo2D categoria="hatch" vista="esquerda" cores={cores} selecionada={peca} prefixo="ap" className="h-44 w-full md:h-56" aoTocar={(k) => {
        mexeu.current = true; setPeca(k);
        setCores((x) => { const ordem = [AZUL, AMARELO, VERMELHO, ROXO], i = ordem.indexOf(x[k]?.[0]); const { [k]: _, ...resto } = x; return i === ordem.length - 1 ? resto : { ...resto, [k]: [ordem[i + 1]] }; });
      }} />
      <p aria-live="polite" className="mt-2 text-center font-semibold">{peca ? nomePeca(peca) : "Experimente: toque em uma peça"}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">{[[AZUL, "Pintura"], [AMARELO, "Reparo"], [VERMELHO, "Substituição"], [ROXO, "Outros"]].map(([c, n]) => <li key={n} className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: c }} />{n}</li>)}</ul>
    </div>
  );
}
function Valores() {
  return (
    <div className={`mx-auto w-full max-w-sm p-5 ${cartaoClaro}`}>
      <p className="font-semibold">Porta dianteira esquerda</p>
      <ul className="mt-2 divide-y divide-linha">{[["Pintura", "R$ 450,00"], ["Desamassar", "R$ 280,00"]].map(([n, v], i) => <li key={n} className="surgir flex justify-between py-2.5" style={{ animationDelay: `${i * 200}ms` }}><span>{n}</span><span className="font-medium">{v}</span></li>)}</ul>
      <div className="surgir mt-3 flex items-center gap-3 rounded-xl bg-fundo p-3" style={{ animationDelay: "420ms" }}><Icone nome="camera" className="size-7 text-marca" /><span className="text-sm">A foto é salva sozinha e vai para o PDF.</span></div>
      <p className="surgir mt-4 flex items-baseline justify-between font-bold" style={{ animationDelay: "620ms" }}><span>Total</span><span className="text-2xl text-marca">R$ 730,00</span></p>
    </div>
  );
}
function Conversa({ oficina, logo }: { oficina: string; logo: string | null }) {
  return (
    <div className="mx-auto w-full max-w-sm space-y-3 rounded-3xl bg-[#e9e2d8] p-4 text-tinta shadow-xl">
      <div className="surgir ml-auto w-[88%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-2">
        <div className="flex items-center gap-3 rounded-xl bg-white/70 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt="" className="h-12 w-20 object-contain" /> : <Icone nome="orcamentos" className="size-9 text-marca" />}<span className="text-sm"><strong className="block">Orçamento ORC-0001</strong>{oficina}</span></div>
        <p className="p-1.5 text-[15px]">Olá! Aqui está o seu orçamento.</p></div>
      <div className="surgir w-[70%] rounded-2xl rounded-tl-sm bg-white p-3" style={{ animationDelay: "500ms" }}>Ficou ótimo, pode fazer!</div>
      <p className="surgir flex items-center justify-center gap-2 rounded-xl bg-green-700 p-3 font-semibold text-white" style={{ animationDelay: "950ms" }}><Icone nome="certo" grosso className="size-5" />Cliente aprovou o orçamento</p>
    </div>
  );
}
function Caminho() {
  return (
    <ol className={`mx-auto w-full max-w-xs p-5 ${cartaoClaro}`}>{["Em elaboração", "Enviado", "Aprovado", "Em andamento", "Concluído"].map((t, i, l) => (
      <li key={t} className="surgir relative flex items-center gap-4 pb-4 last:pb-0" style={{ animationDelay: `${i * 160}ms` }}>
        {i < l.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 bg-linha" />}<span className="grid size-8 place-items-center rounded-full bg-green-700 text-white"><Icone nome="certo" grosso className="size-4" /></span><span className="font-semibold">{t}</span></li>))}</ol>
  );
}
function Onde({ gerente }: { gerente: boolean }) {
  const l: [NomeIcone, string, string][] = [["orcamentos", "Orçamentos", "Buscar, abrir e recuperar"], ["novo", "Novo", "Começar um orçamento"], ["andamento", "Andamento", "Serviços na oficina"], ["mais", "Menu", gerente ? "Equipe, serviços e oficina" : "Serviços, equipe e sua conta"]];
  return <ul className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">{l.map(([i, t, d], n) => <li key={t} className={`surgir p-4 ${cartaoClaro}`} style={{ animationDelay: `${n * 120}ms` }}><span className="grid size-10 place-items-center rounded-xl bg-carvao text-white"><Icone nome={i} grosso={i === "novo"} /></span><span className="mt-3 block font-semibold">{t}</span><span className="text-sm text-apoio">{d}</span></li>)}</ul>;
}

function TelaInicial() {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mx-auto w-56 rounded-[2.2rem] border-[7px] border-[#2b2e34] bg-linear-to-b from-[#31435c] to-[#121a26] p-4 pb-6 shadow-2xl" aria-hidden>
        <div className="mx-auto mb-5 h-1.5 w-14 rounded-full bg-white/30" />
        <div className="grid grid-cols-3 gap-3.5">{Array.from({ length: 9 }, (_, n) => n === 4
          // eslint-disable-next-line @next/next/no-img-element
          ? <span key={n} className="surgir text-center" style={{ animationDelay: "350ms" }}><img src="/icones/icone-192.png" alt="" className="aspect-square w-full rounded-2xl ring-2 ring-white" /><span className="-mx-3 mt-1 block text-[10px] font-semibold whitespace-nowrap">Orçamentos</span></span>
          : <span key={n} className="block aspect-square rounded-2xl bg-white/14" />)}</div>
      </div>
      <div className="mt-5"><BotaoInstalar className="botao w-full min-h-13 !bg-white !text-tinta" /></div>
    </div>
  );
}

export function Apresentacao({ nome, oficina, logo, gerente, rever }: { nome: string; oficina: string; logo: string | null; gerente: boolean; rever: boolean }) {
  const router = useRouter(), [i, setI] = useState(0), [saindo, setSaindo] = useState(false), [erro, setErro] = useState(""), toque = useRef<[number, number] | null>(null), titulo = useRef<HTMLHeadingElement>(null);
  const cenas: { titulo: string; texto: string; arte: React.ReactNode }[] = [
    { titulo: `Bem-vindo, ${nome}!`, texto: `Você está na ${oficina}. Em um minuto você aprende a usar tudo.`, arte: (
      // eslint-disable-next-line @next/next/no-img-element
      logo ? <img src={logo} alt={`Logo da ${oficina}`} className="surgir mx-auto max-h-56 w-full max-w-md object-contain" /> : <div className="surgir mx-auto grid size-40 place-items-center rounded-[2.5rem] bg-marca"><Icone nome="carro" className="size-24" /></div>) },
    { titulo: "Um orçamento em 3 passos", texto: "Toque em Novo e siga os passos. Tudo é salvo sozinho, mesmo se a internet cair.", arte: <Passos /> },
    { titulo: "Toque na peça do carro", texto: "O desenho acompanha o tipo do veículo. Cada cor mostra um tipo de serviço. Experimente!", arte: <Toque /> },
    { titulo: "Valores e fotos", texto: "Marque o serviço, escreva o valor e tire a foto. O total é calculado na hora.", arte: <Valores /> },
    { titulo: "Envie pelo WhatsApp", texto: "O cliente abre o link, vê tudo e aprova ou recusa. Você também pode mandar em PDF ou imagem.", arte: <Conversa oficina={oficina} logo={logo} /> },
    { titulo: "Acompanhe até a entrega", texto: "A resposta do cliente aparece no Início. Depois, é só atualizar o andamento do serviço.", arte: <Caminho /> },
    { titulo: "Onde fica cada coisa", texto: "Estes são os botões principais. Toda a equipe vê os mesmos orçamentos.", arte: <Onde gerente={gerente} /> },
    { titulo: "Deixe na tela inicial", texto: "Instale para abrir com um toque, como qualquer aplicativo. É opcional e não ocupa quase nada.", arte: <TelaInicial /> },
  ];
  const ultima = i === cenas.length - 1, guiado = gerente && !rever;
  const sair = useCallback(async () => {
    setSaindo(true); setErro("");
    try { if (!rever) await concluirApresentacao(); } catch { setErro("Sem conexão. Tente de novo."); setSaindo(false); return; }
    router.push(guiado ? "/cadastro-guiado" : "/"); router.refresh();
  }, [guiado, rever, router]);
  const ir = useCallback((n: number) => setI((a) => Math.min(cenas.length - 1, Math.max(0, a + n))), [cenas.length]);
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, [i]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "ArrowRight") ir(1); if (e.key === "ArrowLeft") ir(-1); };
    window.addEventListener("keydown", tecla); return () => window.removeEventListener("keydown", tecla);
  }, [ir]);
  const c = cenas[i];
  return (
    <main className="flex min-h-dvh flex-col bg-[radial-gradient(120%_80%_at_100%_0%,#5c0a0f_0%,#1a1c20_45%,#111214_100%)] text-white"
      onPointerDown={(e) => { toque.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const t = toque.current; toque.current = null; if (!t || e.pointerType === "mouse") return; const dx = e.clientX - t[0]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - t[1])) ir(dx < 0 ? 1 : -1); }} style={{ touchAction: "pan-y" }}>
      <header className="mx-auto w-full max-w-5xl px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex gap-1.5" aria-hidden>{cenas.map((_, n) => <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"><span className={`block h-full rounded-full bg-white transition-[width] duration-500 ${n <= i ? "w-full" : "w-0"}`} /></span>)}</div>
        <div className="mt-2 flex items-center justify-between"><p className="text-sm text-zinc-300">{i + 1} de {cenas.length}</p>{!ultima && <button type="button" className="min-h-11 px-2 font-semibold text-zinc-200" disabled={saindo} onClick={sair}>{rever ? "Fechar" : "Pular"}</button>}</div>
      </header>
      <div key={i} className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center gap-7 px-5 py-4 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>{c.arte}</div>
        <div className="surgir order-first text-center lg:order-none lg:text-left"><h1 ref={titulo} tabIndex={-1} className="font-titulo text-4xl font-bold leading-tight outline-none md:text-5xl">{c.titulo}</h1><p className="mx-auto mt-3 max-w-md text-lg text-zinc-200 lg:mx-0">{c.texto}</p></div>
      </div>
      <footer className="mx-auto w-full max-w-5xl px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <p aria-live="polite" className="pb-2 text-center text-sm font-medium text-red-200 empty:hidden">{erro}</p>
        <div className="flex gap-3 lg:justify-end">
          {i > 0 && <button type="button" className="min-h-13 rounded-xl border border-white/40 px-6 font-semibold" onClick={() => ir(-1)}>Voltar</button>}
          <button type="button" className="botao min-h-13 flex-1 text-lg lg:min-w-64 lg:flex-none" disabled={saindo} onClick={() => (ultima ? void sair() : ir(1))}>{saindo ? "Abrindo…" : !ultima ? "Próximo" : guiado ? "Cadastrar a oficina" : rever ? "Concluir" : "Começar a usar"}</button>
        </div>
      </footer>
    </main>
  );
}
