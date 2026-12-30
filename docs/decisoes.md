# Decisões

## Produto
- Vistas 2D primeiro; o 3D vem depois, com modelos simplificados por categoria.
- Orçamento aprovado que tiver peças ou valores alterados volta para "Enviado" e pede nova aprovação.
- "Em andamento" é status da execução, não do orçamento. "Expirado" muda sozinho pela validade.
- Telefone do cliente é obrigatório.
- Tela "Selecionar veículo" (Fase 3): busca por marca ou modelo, filtro por categoria e faixa de anos. Cada modelo aponta para um desenho próprio ou para o da categoria.

## Técnica
- O isolamento fica no banco (RLS), não só nas telas.
- Só o resumo (hash) do convite é guardado; por isso o link aparece uma única vez.
- A conta nasce confirmada pela função `cadastro`, pois não há serviço de e-mail. Quando houver, ativar a confirmação e a recuperação de senha.
- As funções `SECURITY DEFINER` públicas são intencionais: conferem o usuário ou o token antes de agir.
- Uma pessoa pode participar de mais de uma oficina; a ativa fica em um cookie e é sempre validada.

## Orçamentos
- `save_budget` grava o orçamento inteiro em uma transação, recalcula os totais e devolve conflito se outra pessoa salvou antes.
- Todo valor na tela é inteiro em centavos. O banco é quem decide o total final.
- Cada alteração vai primeiro para o aparelho (`src/lib/rascunhos.ts`) e depois para o banco. Fotos precisam de internet.
- "Expirado" é calculado pela validade na view `budgets_view`.
- O link do cliente aceita resposta só para a versão que ele está vendo.
- As fotos ficam em pasta privada; o cliente as recebe pela função `foto-publica`.

## Desenhos
- `src/lib/veiculos/geometria.ts` gera as 5 vistas 2D e o 3D de 26 estilos. São desenhos próprios, sem copiar marcas; `desenhoDoModelo` liga cada modelo ao mais parecido. Para um modelo específico, basta criar novos parâmetros.
- PDF e imagem usam o mesmo layout (`src/lib/documento.ts`).

- Sem data de validade escolhida, o orçamento vale 10 dias. A data automática é contada de novo no envio; a escolhida pela pessoa nunca muda.

## Publicação
- A Vercel não está ligada ao GitHub: cada publicação busca um commit do repositório público. Se ele virar privado, é preciso trocar esse método.

## Primeiro acesso
- `/bem-vindo` aparece para toda pessoa nova (`profiles.onboarded_at`). O gerente segue para `/cadastro-guiado`, que salva cada resposta na hora.
- Bancos externos de desenhos com peças separadas são pagos por veículo; por isso não há importação.

## Pendências
- Serviço de e-mail para recuperar senha e confirmar contas.
- Assinaturas e pagamentos (fora da primeira versão).
