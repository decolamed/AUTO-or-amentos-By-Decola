"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Dialogo } from "./Dialogo";
import { Icone } from "./Icone";

type Convite = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Janela = Window & { __instalar?: Convite | null };
type Aparelho = "iphone" | "android" | "computador";
function aparelho(): Aparelho {
  const u = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "iphone";
  return /Android/.test(u) ? "android" : "computador";
}
const instalado = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true || !!(window as { __instalado?: boolean }).__instalado;
const assinar = (f: () => void) => { window.addEventListener("instalar", f); return () => window.removeEventListener("instalar", f); };

const Compartilhar = () => <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12M8 6.500 12 3l4 3.500M8 10H5.500v10.500h13V10H16" /></svg>;
const Mais = () => <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 4h16v16H4zM12 8.500v7M8.500 12h7" /></svg>;
const Pontos = () => <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>;
const PASSOS: Record<Aparelho, [React.ReactNode, string, string][]> = {
  iphone: [[<Compartilhar key="a" />, "Toque em Compartilhar", "É o quadrado com uma seta para cima, na barra do navegador. Se não aparecer, toque antes nos três pontos."], [<Mais key="b" />, "Escolha Adicionar à Tela de Início", "Role a lista para baixo até encontrar."], [<Icone key="c" nome="certo" grosso />, "Toque em Adicionar", "O ícone aparece na tela. Na primeira vez, entre com seu e-mail e senha."]],
  android: [[<Pontos key="a" />, "Abra o menu do navegador", "São os três pontos ou os três traços, perto do endereço."], [<Mais key="b" />, "Escolha Adicionar à tela inicial", "Em alguns celulares aparece como Instalar app."], [<Icone key="c" nome="certo" grosso />, "Confirme em Instalar", "O ícone aparece junto com seus outros aplicativos."]],
  computador: [[<Pontos key="a" />, "Abra o menu do Chrome ou do Edge", "Fica no canto de cima, à direita."], [<Mais key="b" />, "Escolha a opção de instalar o app", "Também pode aparecer um ícone de instalar na barra de endereço."], [<Icone key="c" nome="certo" grosso />, "Confirme em Instalar", "O app abre em uma janela própria."]],
};

export function BotaoInstalar({ className = "botao w-full" }: { className?: string }) {
  const convite = useSyncExternalStore(assinar, () => (window as Janela).__instalar ?? null, () => null);
  const pronto = useSyncExternalStore(assinar, instalado, () => false);
  const [tipo, setTipo] = useState<Aparelho>("android"), [ajuda, setAjuda] = useState(false);
  useEffect(() => setTipo(aparelho()), []);
  if (pronto) return <p className="flex min-h-13 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 font-semibold text-white"><Icone nome="certo" grosso className="size-5" />Aplicativo instalado</p>;
  async function instalar() {
    if (!convite) return setAjuda(true);
    await convite.prompt();
    if ((await convite.userChoice).outcome === "accepted") { (window as Janela).__instalar = null; window.dispatchEvent(new Event("instalar")); }
  }
  return (
    <>
      <button type="button" className={`${className} gap-2.5`} onClick={() => void instalar()}><Icone nome="baixar" className="size-5.5" />{tipo === "computador" ? "Instalar no computador" : "Instalar no celular"}</button>
      {ajuda && (
        <Dialogo titulo={tipo === "computador" ? "Instalar no computador" : "Adicionar à tela inicial"} aoFechar={() => setAjuda(false)} rodape={<button type="button" className="botao w-full" onClick={() => setAjuda(false)}>Entendi</button>}>
          <ol className="space-y-3">{PASSOS[tipo].map(([icone, titulo, texto], i) => (
            <li key={titulo} className="flex items-center gap-4 rounded-2xl bg-fundo p-4"><span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-carvao text-white">{icone}</span><span><span className="block font-semibold">{i + 1}. {titulo}</span><span className="text-sm text-apoio">{texto}</span></span></li>))}</ol>
        </Dialogo>
      )}
    </>
  );
}
