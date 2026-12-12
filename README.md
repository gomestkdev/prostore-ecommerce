# Prostore

Loja virtual construída com Next.js (App Router), React 19, Prisma 7 sobre PostgreSQL (Neon) e Auth.js v5.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Cache Components, Partial Prefetching) |
| Interface | React 19, Tailwind CSS 4, componentes shadcn sobre Base UI, lucide-react, next-themes |
| Autenticação | Auth.js v5 (`next-auth`), sessão JWT, provider Credentials, `@auth/prisma-adapter` |
| Persistência | PostgreSQL (Neon) via Prisma ORM 7 com driver adapter `@prisma/adapter-neon` |
| Validação | Zod 4 |
| Logs | Pino 10 + pino-pretty |
| Qualidade | TypeScript 5 (`strict`), ESLint 9 (`eslint-config-next`) |

## Pré-requisitos

- Node.js 20.9 ou superior (desenvolvido com Node.js 24)
- npm 10 ou superior
- Banco PostgreSQL acessível (recomendado: Neon)

## Instalação

```bash
git clone <url-do-repositorio> prostore
cd prostore
npm install            # executa `prisma generate` no postinstall
cp .env.example .env   # preencha as variáveis (ver seção abaixo)
npx prisma migrate deploy
npm run seed-prisma    # opcional: popula produtos e usuários de exemplo
npm run dev
```

A aplicação fica disponível em <http://localhost:3000>.

Usuários criados pelo seed (somente para desenvolvimento):

| E-mail | Senha | Papel |
|---|---|---|
| `admin@example.com` | `123456` | admin |
| `user@example.com` | `123456` | user |

> O seed **apaga** todos os usuários, sessões e produtos antes de inserir os dados de exemplo. Com `NODE_ENV=production` ele é bloqueado, a menos que `ALLOW_PRODUCTION_SEED=true`.

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (Turbopack) |
| `npm run build` | Build de produção (inclui verificação de tipos) |
| `npm run start` | Servidor de produção a partir do build |
| `npm run lint` | ESLint em todo o projeto |
| `npm run seed-prisma` | Recria os dados de exemplo (`db/seed.ts`) |
| `npx tsc --noEmit` | Verificação de tipos isolada |
| `npx prisma migrate dev` | Cria/aplica migrations em desenvolvimento |

## Variáveis de ambiente

O modelo completo está em [`.env.example`](.env.example). O arquivo `.env` nunca deve ser versionado.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | String de conexão PostgreSQL usada pela aplicação, pelo Prisma CLI e pelo seed |
| `AUTH_SECRET` | sim | Chave de assinatura/criptografia dos JWTs do Auth.js (`npx auth secret`). `NEXTAUTH_SECRET` ainda é aceita como alternativa legada |
| `AUTH_URL` | fora da Vercel | URL pública usada pelo Auth.js para montar redirects |
| `NEXT_PUBLIC_APP_NAME` | não | Nome exibido na interface (padrão `Prostore`) |
| `NEXT_PUBLIC_APP_DESCRIPTION` | não | Descrição usada nos metadados |
| `NEXT_PUBLIC_SERVER_URL` | não | URL base para metadados (padrão `http://localhost:3000`) |
| `LATEST_PRODUCTS_LIMIT` | não | Quantidade de produtos na home (padrão `4`) |
| `LOG_LEVEL` | não | `fatal`, `error`, `warn`, `info`, `debug` ou `trace` |
| `LOG_TO_FILE` | não | `true`/`false`: grava em arquivo (padrão `true`, exceto na Vercel) |
| `LOG_DIR` | não | Diretório do arquivo de log (padrão `./logs`) |
| `LOG_PRETTY` | não | `true` força saída formatada no console em produção |
| `ALLOW_PRODUCTION_SEED` | não | `true` libera o seed com `NODE_ENV=production` |

## Arquitetura

```
.
├── app/                        # Rotas (App Router)
│   ├── (auth)/                 # Grupo de rotas de autenticação (layout centralizado)
│   │   ├── sign-in/            # Página e formulário de login
│   │   └── sign-up/            # Página e formulário de cadastro
│   ├── (root)/                 # Grupo da loja (header + footer)
│   │   ├── page.tsx            # Home: produtos mais recentes
│   │   └── product/[slug]/     # Detalhe do produto
│   ├── api/auth/[...nextauth]/ # Handlers HTTP do Auth.js
│   ├── layout.tsx              # Layout raiz (fonte, tema, metadados)
│   ├── loading.tsx / not-found.tsx
├── components/
│   ├── ui/                     # Primitivos shadcn/Base UI (gerados; evitar edição manual)
│   └── shared/
│       ├── auth/               # AuthCard, RedirectIfAuthenticated, SubmitButton, FormMessage
│       ├── header/             # Header, menu, alternância de tema, botão do usuário
│       ├── footer/
│       └── product/            # Card, lista, galeria e preço de produto
├── hooks/                      # Hooks de cliente (ex.: useCallbackUrl)
├── lib/
│   ├── actions/                # Server actions e consultas cacheadas
│   ├── constants/              # Constantes e valores padrão
│   ├── observability/          # Handlers de eventos do servidor (início, erros)
│   ├── errors.ts               # Tradução de erros em mensagens seguras (servidor)
│   ├── logger.ts               # Logger Pino (servidor)
│   ├── utils.ts                # Utilitários isomórficos (cn, callbackUrl seguro etc.)
│   └── validator.ts            # Schemas Zod
├── db/
│   ├── prisma.ts               # Client Prisma (singleton, adapter Neon, extensões)
│   ├── seed.ts                 # Seed de desenvolvimento
│   └── sample-data.ts
├── prisma/                     # schema.prisma e migrations
├── types/                      # Tipos de domínio e extensão de tipos do Auth.js
├── auth.ts                     # Configuração do Auth.js
├── proxy.ts                    # Log de requisições e correlação (x-request-id)
├── instrumentation.ts          # Registro de início do servidor e de erros não tratados
└── prisma7.config.ts           # Configuração do Prisma CLI
```

### Fluxos principais

**Catálogo.** `lib/actions/product.actions.ts` expõe consultas marcadas com `"use cache"` e `cacheLife("minutes")`. As páginas renderizam o conteúdo dinâmico dentro de `<Suspense>`, compatível com Cache Components/PPR. O client Prisma converte `price` e `rating` (`Decimal`) em `string` por meio de `$extends`.

**Autenticação.**

1. O formulário (`useActionState`) chama a server action `signInWithCredentials` ou `signUpUser` (`lib/actions/user.actions.ts`).
2. A entrada é validada com Zod; o e-mail é normalizado (minúsculas, sem espaços).
3. No cadastro, a senha é gravada com hash bcrypt (assíncrono).
4. `signIn("credentials")` executa o `authorize` em `auth.ts`, que valida novamente e compara a senha.
5. Os callbacks `jwt`/`session` propagam `id` e `role` para a sessão (tipados em `types/next-auth.d.ts`).
6. O redirecionamento usa o `callbackUrl` da URL, aceito apenas quando é um caminho interno (`getSafeCallbackUrl`), o que evita redirecionamentos abertos.

**Header.** `UserButton` lê a sessão no servidor dentro de `<Suspense>`, mantendo o restante do layout pré-renderizável.

## Logs

O logger fica em `lib/logger.ts` (Pino) e é usado apenas no servidor. Cada módulo cria um *child logger* com o campo `module` (`auth`, `user.actions`, `product.actions`, `prisma`, `http`, `server`, `seed`).

### Destinos

| Destino | Formato | Quando |
|---|---|---|
| Console | Colorido e legível (pino-pretty) | Desenvolvimento, ou produção com `LOG_PRETTY=true` |
| Console | JSON (uma linha por evento) | Produção |
| `logs/app.log` | JSON (uma linha por evento) | Sempre que `LOG_TO_FILE` não for `false` (desativado por padrão na Vercel) |

O diretório `logs/` é criado automaticamente e está no `.gitignore`. Não há rotação automática: em servidores próprios, configure `logrotate` (ou equivalente) para `logs/app.log`.

### O que é registrado

- **Requisições** (`proxy.ts`): método, caminho, se é prefetch ou server action, e um `requestId`. O identificador também é devolvido no cabeçalho `x-request-id`, o que permite correlacionar o log com a resposta.
- **Início do servidor** (`instrumentation.ts`): versão do Node.js, PID, nível de log e caminho do arquivo.
- **Erros não tratados** (`instrumentation.ts`, `onRequestError`): erros de renderização, rotas, server actions e proxy, com stack trace, `digest`, rota e tipo de renderização.
- **Autenticação**: tentativas de login (sucesso e falha), cadastro, e-mail duplicado e logout.
- **Banco**: avisos e erros emitidos pelo Prisma.
- **Catálogo**: consultas (nível `debug`) e produtos não encontrados.

### Proteção de dados

- `password`, `confirmPassword`, tokens e os cabeçalhos `cookie`/`authorization` são substituídos por `[REDACTED]`.
- E-mails são registrados mascarados (`jo***@exemplo.com`) por meio de `maskEmail()`.
- Mensagens de erro exibidas ao usuário passam por `formatError()` (`lib/errors.ts`), que nunca expõe detalhes internos.

### Consultando o arquivo

```bash
tail -f logs/app.log | npx pino-pretty                   # acompanhar formatado
grep '"level":50' logs/app.log | npx pino-pretty         # somente erros
grep '"requestId":"<id>"' logs/app.log                   # eventos de uma requisição
```

## Convenções

- Os imports usam o alias `@/` (raiz do projeto): primeiro pacotes externos, depois módulos internos.
- Server actions ficam em `lib/actions/*.actions.ts` com `"use server"` e retornam `AuthActionState` (ou equivalente) em vez de lançar erros para a interface.
- Código que depende de Node.js ou do Prisma (`lib/logger.ts`, `lib/errors.ts`, `db/`) não deve ser importado por componentes `"use client"`.
- Os componentes em `components/ui/` são gerados pelo shadcn; customizações ficam em `components/shared/`.
- Componentes que leem cookies, cabeçalhos ou a sessão devem ficar dentro de `<Suspense>` e chamar `await connection()` antes de usar APIs não determinísticas (exigência de Cache Components).

## Banco de dados

```bash
npx prisma migrate dev --name <descricao>   # nova migration em desenvolvimento
npx prisma migrate deploy                   # aplicar migrations em produção
npx prisma studio                           # inspecionar dados
```

O client é gerado em `lib/generated/prisma` (ignorado pelo Git) a cada `npm install`.
