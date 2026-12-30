import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type Cookie = { name: string; value: string; options: CookieOptions };
const PUBLICAS = ["/entrar", "/cadastro", "/convite", "/o", "/orcamento"];

// Renova a sessão e manda para o login quem não entrou. A proteção real dos dados fica no banco (RLS).
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista: Cookie[]) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const publica = PUBLICAS.some((p) => request.nextUrl.pathname === p || request.nextUrl.pathname.startsWith(p + "/"));
  if (!user && !publica) {
    const destino = NextResponse.redirect(new URL("/entrar", request.url));
    resposta.cookies.getAll().forEach((c) => destino.cookies.set(c));
    return destino;
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/|oficinas/|icones/|manifest.webmanifest|versao$|sw\\.js|.*\\.(?:png|svg|ico)$).*)"],
};
