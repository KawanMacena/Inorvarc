# Estrutura do front-end

Objetivo: manter o visual do Figma Make e a lógica do Supabase separados, para facilitar manutenção.

## Camadas

1. `assets/css/tokens.css`  
   Cores, raios, sombras e tipografia. Qualquer ajuste de marca começa aqui.

2. `assets/css/base.css`  
   Componentes reutilizáveis: `.shell`, `.glass`, `.btn`, `.campo`, `.chip`.

3. CSS da página  
   Só o que é específico da tela (`acesso.css`, `cidadao.css`, `painel.css`, `gerenciamento.css`).

4. JavaScript da página  
   Fluxo da tela. Auth/banco ficam em `cliente-supabase.js` e helpers em `ocorrencias.js`.

## Páginas

| Rota | Papel |
|---|---|
| `paginas/acesso/` | Landing + login/cadastro cidadão/gestor |
| `paginas/cidadao/` | Relato e acompanhamento |
| `paginas/painel/` | Lista e totais do admin |
| `paginas/gerenciar/` | Detalhe, status e notas |

## Como alterar com segurança

- Mudar cor/fonte: edite `tokens.css`.
- Mudar botão/card padrão: edite `base.css`.
- Mudar layout de uma tela: edite só o CSS/HTML daquela pasta.
- Não misture chave secreta do Supabase no front.
- Preserve `id` e `data-*` usados pelo JS ao mexer no HTML.
