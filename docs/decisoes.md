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

## Fases
1. Fundação. 2. Orçamentos. 3. Mapa do veículo. 4. Fotos e documentos. 5. Complementos e 3D.
