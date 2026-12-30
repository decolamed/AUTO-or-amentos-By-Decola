import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

type Cookie = { name: string; value: string; options: CookieOptions };

export async function supabaseServidor() {
  const loja = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista: Cookie[]) => {
        try {
          lista.forEach(({ name, value, options }) => loja.set(name, value, options));
        } catch {
          // Em páginas não dá para gravar cookies; o proxy.ts já renova a sessão.
        }
      },
    },
  });
}
