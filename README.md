# Inovarc

Sistema de gestão de problemas urbanos. O cidadão registra uma ocorrência e o administrador acompanha e atualiza o status no painel.

O site é feito em HTML, CSS e JavaScript. O banco de dados e o login ficam no Supabase.

## Branches

- `main`: versão atual do projeto, com acesso, painel, gerenciamento e área do cidadão ligados ao Supabase.
- `kawan`: protótipos visuais (ícones e CSS). O visual útil já foi adaptado na `main`.
- `ewerton`: versão antiga do front; a tela de gerenciamento dela já entrou na `main`.

## Estrutura

```
index.html                  abre a tela de acesso
paginas/
  acesso/                   landing Figma + login/cadastro
  cidadao/                  relato e acompanhamento das solicitações
  painel/                   painel de ocorrências (só administrador)
  gerenciar/                detalhes de uma ocorrência (só administrador)
assets/
  css/
    tokens.css              cores, tipografia e medidas da marca
    base.css                componentes compartilhados (.shell, .glass, .btn)
    acesso.css / cidadao.css / painel.css / gerenciamento.css
  img/                      logos e imagens
  js/                       scripts de cada tela e a conexão com o Supabase
docs/estrutura-front.md     guia rápido para manutenção do front
```

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No SQL Editor, cole o conteúdo de `supabase/migrations/20261120000000_esquema_inicial.sql` e execute (a pasta `supabase/` fica local e não sobe no git).
3. Em Project Settings > API, copie a URL e a chave publicável para `assets/js/supabase-config.js`. Não use a chave `service_role` nem `sb_secret_...`.
4. Em Authentication > Providers > Email, deixe a confirmação de e-mail ligada.
5. Em Authentication > URL Configuration, coloque o endereço da tela de acesso em Site URL e em Redirect URLs (por exemplo `http://127.0.0.1:5500/paginas/acesso/index.html`).
6. Abra o site por um servidor local: `npx http-server -p 5500`.
7. Cadastre um administrador, confirme o e-mail e aprove no SQL Editor:

```sql
update public.administrador set aprovado = true where email = 'pessoa@prefeitura.gov.br';
```

### Login com Google

1. No Google Cloud Console, configure a tela de consentimento OAuth e um client "Aplicativo da Web".
2. Origens JavaScript: endereço do site (ex.: `http://127.0.0.1:5500`).
3. Redirect URI: `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
4. No Supabase, Authentication > Providers > Google, cole Client ID e Client Secret.

## Banco de dados

| Tabela | O que guarda |
|---|---|
| `usuario` | nome e perfil de quem tem conta |
| `administrador` | e-mail, CNPJ, instituição e se o cadastro foi aprovado |
| `categoria` | tipos de problema |
| `ocorrencia` | descrição, categoria, status e data |
| `localizacao` | endereço, latitude e longitude |
| `imagem` | caminho das fotos (até 5 por ocorrência) |
| `historico_status` | mudanças de status |
| `nota_ocorrencia` | notas internas dos administradores |

Para registrar um relato, o front chama a função `registrar_ocorrencia`.

## Segurança

- Todas as tabelas têm RLS.
- Só administrador aprovado vê todas as ocorrências e muda o status.
- Fotos ficam em bucket privado `ocorrencias`.
- A biblioteca do Supabase carrega com versão fixa e hash de integridade.
- As páginas usam Content-Security-Policy.

## O que já está pronto

- Login, cadastro, Google e recuperação de senha.
- Painel e gerenciamento ligados ao banco (totais, tabela, status, notas, fotos).
- Área do cidadão: nova solicitação (categoria, GPS/endereço, fotos) e lista das próprias ocorrências.

## O que ainda pode melhorar

- Tela para aprovar administradores.
- Campo real de "atribuir equipe" no banco.
- Paginação no painel.
- Atualizar `docs/modelo-er.png` com o DER novo.
- Antes de publicar: CAPTCHA, MFA dos admins e Security Advisor do Supabase.
