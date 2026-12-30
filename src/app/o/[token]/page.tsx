import { notFound, redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";

// Links longos enviados antes continuam funcionando.
export default async function LinkAntigo({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();
  const { data } = await (await supabaseServidor()).rpc("resolve_old_link", { p_token: token });
  if (!data) notFound();
  redirect(`/orcamento/${data}`);
}
