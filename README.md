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
  painel/                   lista paginada e mapa de calor (só administrador)
  gerenciar/                detalhes de uma ocorrência (só administrador)
  administradores/          aprovar ou revogar gestores (só administrador)
assets/
  css/
    tokens.css              cores, tipografia e medidas da marca
    base.css                componentes compartilhados (.shell, .topo, .selo-status, .btn, .paginacao)
    acesso.css / cidadao.css / painel.css / gerenciamento.css
  img/                      logos e imagens
  js/                       scripts de cada tela, conexão com o Supabase e mapa.js (Leaflet)
```

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No SQL Editor, execute na ordem (a pasta `supabase/` fica local e não sobe no git):
   1. `supabase/migrations/20261120000000_esquema_inicial.sql`
   2. `supabase/migrations/20261218000000_equipe_aprovacao_mfa.sql` (coluna `equipe`, aprovação de gestores e MFA obrigatório)
   3. `supabase/migrations/20261218010000_funcoes_privadas.sql` (move as funções de permissão para o schema `private`, como pede o Security Advisor)
3. Em Project Settings > API, copie a URL e a chave publicável para `assets/js/supabase-config.js`. Não use a chave `service_role` nem `sb_secret_...`.
4. Em Authentication > Providers > Email, deixe a confirmação de e-mail ligada.
5. Em Authentication > URL Configuration, coloque o endereço da tela de acesso em Site URL e em Redirect URLs (por exemplo `http://127.0.0.1:5500/paginas/acesso/index.html`).
6. Abra o site por um servidor local: `npx http-server -p 5500`.
7. O primeiro administrador precisa ser aprovado no SQL Editor. Os próximos são aprovados pela tela **Administradores** do painel:

```sql
update public.administrador set aprovado = true where email = 'pessoa@prefeitura.gov.br';
```

### Confirmação por e-mail (cadastro e nova senha)

Depois de criar a conta ou pedir nova senha, o site abre uma tela de confirmação. A pessoa pode digitar o **código** do e-mail ou clicar no **link**. Há um botão de reenvio, liberado a cada 60 segundos. Se alguém tentar entrar sem ter confirmado o e-mail, o site leva para essa mesma tela.

Para o e-mail trazer o código, edite os modelos em Authentication > Emails:

**Confirm signup** (assunto: `Confirme seu cadastro no Inovarc`)

```html
<h2>Bem-vindo ao Inovarc</h2>
<p>Seu código de confirmação:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Ou clique no link para ativar a conta:</p>
<p><a href="{{ .ConfirmationURL }}">Confirmar meu e-mail</a></p>
<p>Se você não criou esta conta, ignore este e-mail.</p>
```

**Reset password** (assunto: `Redefinir sua senha do Inovarc`)

```html
<h2>Redefinir senha</h2>
<p>Seu código para criar uma nova senha:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Ou clique no link:</p>
<p><a href="{{ .ConfirmationURL }}">Criar nova senha</a></p>
<p>Se você não pediu isso, ignore este e-mail. Sua senha continua a mesma.</p>
```

Também confira:
- Em Authentication > Sign In / Providers > Email, deixe **Confirm email** ligado.
- O servidor de e-mail padrão do Supabase manda só alguns e-mails por hora. Para uso real, configure um SMTP próprio em Authentication > Emails > SMTP Settings.
- O link precisa ser aberto no mesmo navegador em que a pessoa fez o pedido. Em outro navegador, use o código.

### Verificação em duas etapas (MFA) dos administradores

Depois da segunda migração, todo administrador precisa confirmar um código de um aplicativo autenticador (Google Authenticator, Microsoft Authenticator etc.) para entrar no painel. No primeiro acesso a tela mostra um QR Code para cadastrar o aplicativo. Nos acessos seguintes, pede só o código de 6 dígitos.

A regra também vale no banco: as políticas de administrador só aceitam sessões que passaram pelo código (`aal2`).

### CAPTCHA (Cloudflare Turnstile)

1. Em [dash.cloudflare.com](https://dash.cloudflare.com) > Turnstile, crie um widget com o domínio do site (inclua `127.0.0.1` para testes).
2. No Supabase, Authentication > Attack Protection > CAPTCHA, ative, escolha Turnstile e cole a **Secret Key**.
3. Cole a **Site Key** em `CAPTCHA_CHAVE_SITE`, no `assets/js/supabase-config.js`.

Com a chave vazia, o site funciona sem CAPTCHA. Ligue os dois lados juntos: com o CAPTCHA ativo no Supabase, login, cadastro e recuperação de senha só funcionam se o front mandar o token.

### Login com Google

1. No Google Cloud Console, configure a tela de consentimento OAuth e um client "Aplicativo da Web".
2. Origens JavaScript: endereço do site (ex.: `http://127.0.0.1:5500`).
3. Redirect URI: `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
4. No Supabase, Authentication > Providers > Google, cole Client ID e Client Secret.

## Deploy

O site é estático: Vercel, Netlify ou Cloudflare Pages servem a pasta raiz sem build. `vercel.json` (Vercel) e `_headers` (Netlify/Cloudflare) adicionam cabeçalhos de segurança; `.vercelignore` evita subir `.env`, `client_secret_*.json`, `supabase/` e `docs/` pelo CLI.

Antes de publicar, troque `SEU-DOMINIO` pelo endereço real:

1. Supabase > Authentication > URL Configuration: **Site URL** `https://SEU-DOMINIO/paginas/acesso/index.html` e, em **Redirect URLs**, `https://SEU-DOMINIO/**`.
2. Cloudflare Turnstile: adicione `SEU-DOMINIO` nos hostnames do widget.
3. Google Cloud: adicione `https://SEU-DOMINIO` nas origens JavaScript e publique a tela de consentimento (em modo teste, só e-mails cadastrados entram).
4. Rode `supabase/remover_dados_de_teste.sql` para apagar as contas de teste.
5. Use HTTPS (os hosts acima já usam): câmera e GPS não funcionam em HTTP.

## Banco de dados

| Tabela | O que guarda |
|---|---|
| `usuario` | nome e perfil de quem tem conta |
| `administrador` | e-mail, CNPJ, instituição e se o cadastro foi aprovado |
| `categoria` | tipos de problema |
| `ocorrencia` | descrição, categoria, status, data e equipe responsável |
| `localizacao` | endereço, latitude e longitude |
| `imagem` | caminho das fotos (até 5 por ocorrência) |
| `historico_status` | mudanças de status |
| `nota_ocorrencia` | notas internas dos administradores |

Para registrar um relato, o front chama a função `registrar_ocorrencia`.

## Segurança

- Todas as tabelas têm RLS.
- Só administrador aprovado **e com MFA confirmado** vê todas as ocorrências, muda status e aprova gestores.
- Um administrador não consegue alterar a própria aprovação.
- Fotos ficam em bucket privado `ocorrencias`.
- Supabase e Leaflet carregam com versão fixa e hash de integridade.
- As páginas usam Content-Security-Policy.
- CAPTCHA opcional (Turnstile) em login, cadastro e recuperação de senha.

## O que já está pronto

- Login, cadastro, Google, recuperação de senha, CAPTCHA e MFA para administradores.
- Painel com lista paginada e mapa de calor (Leaflet + OpenStreetMap) das ocorrências com GPS.
- Gerenciamento: status, notas, fotos, minimapa e equipe responsável salva no banco.
- Tela de aprovação de administradores.
- Área do cidadão: nova solicitação (categoria, GPS/endereço, fotos do arquivo ou da câmera) e lista paginada das próprias ocorrências.
- Nenhuma tela rola a página. Listas longas são paginadas pelo tamanho da janela.

## O que ainda pode melhorar

- Mostrar no mapa as ocorrências que têm só endereço (precisa de geocodificação).
- Ligar a proteção contra senhas vazadas (Authentication > Attack Protection), se o plano permitir.
