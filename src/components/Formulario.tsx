"use client";

import { startTransition, useActionState, useState } from "react";
import type { Estado } from "@/app/acoes";
import { confirmar, type Pergunta } from "./Confirmacao";

type Props = {
  acao: (e: Estado, f: FormData) => Promise<Estado>;
  children?: React.ReactNode; botao: string; claro?: boolean; confirmar?: Pergunta; className?: string;
};

export function Formulario({ acao, children, botao, claro, confirmar: pergunta, className = "space-y-4" }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, null);
  return (
    // onSubmit em vez de action: assim o que foi digitado não some quando há erro.
    <form className={className} action={enviar} onSubmit={async (e) => {
      e.preventDefault();
      const dados = new FormData(e.currentTarget);
      if (pergunta && !(await confirmar(pergunta))) return;
      startTransition(() => enviar(dados));
    }}>
      {children}
      <button className={claro ? "botao-claro" : "botao w-full"} disabled={enviando}>{enviando ? "Aguarde…" : botao}</button>
      <div aria-live="polite" className="empty:hidden">
        {estado?.erro && <p className="text-sm font-medium text-marca-escura">{estado.erro}</p>}
        {estado?.ok && <p className="text-sm font-medium text-green-800">{estado.ok}</p>}
        {estado?.link && <LinkConvite link={estado.link} />}
      </div>
    </form>
  );
}

function LinkConvite({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false);
  const mensagem = `Você foi convidado para a equipe da oficina no Auto Orçamentos. Crie sua conta por este link: ${link}`;
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-fundo p-4">
      <p className="text-sm">Copie agora: por segurança, este link não aparece de novo.</p>
      <input className="campo text-sm" readOnly value={link} aria-label="Link do convite" onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao-claro" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopiado(true); } catch { setCopiado(false); }
        }}>{copiado ? "Copiado" : "Copiar link"}</button>
        <a className="botao-claro" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}>Enviar no WhatsApp</a>
      </div>
    </div>
  );
}

export function Campo({ rotulo, dica, ...props }: { rotulo: string; dica?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <input className="campo" {...props} />
      {dica && <span className="mt-1 block text-sm text-apoio">{dica}</span>}
    </label>
  );
}

export function CampoSenha({ rotulo, name, nova }: { rotulo: string; name: string; nova?: boolean }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div>
      <label className="rotulo" htmlFor={name}>{rotulo}</label>
      <div className="relative">
        <input id={name} name={name} className="campo pr-24" type={visivel ? "text" : "password"} required
          minLength={nova ? 8 : undefined} maxLength={72} autoComplete={nova ? "new-password" : "current-password"} />
        <button type="button" className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-apoio" onClick={() => setVisivel(!visivel)}>
          {visivel ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {nova && <p className="mt-1 text-sm text-apoio">Pelo menos 8 caracteres.</p>}
    </div>
  );
}
