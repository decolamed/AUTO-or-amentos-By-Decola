# Auto Orçamentos by Decola

Orçamentos de funilaria e pintura para várias oficinas. Next.js, Supabase e Vercel.

- `src/app`: telas e ações do servidor (`acoes.ts`)
- `src/lib/contexto.ts`: usuário, oficina ativa e papel
- `supabase/migrations`: banco e regras de isolamento (RLS)
- `supabase/functions/cadastro`: criação de conta
- `supabase/tests/isolamento.sql`: teste de permissões (desfaz tudo no fim)
- `docs/decisoes.md`: decisões e fases

Variáveis necessárias em `.env.example`. Rodar: `npm install` e `npm run dev`.
