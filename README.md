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
| Qualidade | TypeScript 5 (`strict`), ESLint 9 (`eslint-config-next`), Vitest 5 + React Testing Library |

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
| `npm run typecheck` | Verificação de tipos isolada (`tsc --noEmit`) |
| `npm test` | Suíte de testes (Vitest, execução única) |
| `npm run test:watch` | Testes em modo observação |
| `npm run test:coverage` | Testes com relatório de cobertura em `coverage/` |
| `npm run seed-prisma` | Recria os dados de exemplo (`db/seed.ts`) |
| `npx prisma migrate dev` | Cria/aplica migrations em desenvolvimento |

## Variáveis de ambiente

O modelo completo está em [`.env.example`](.env.example). O arquivo `.env` nunca deve ser versionado.

As variáveis são validadas com Zod em `lib/env/` no carregamento dos módulos e novamente na inicialização do servidor (`instrumentation.ts`). Se uma variável indispensável estiver ausente ou inválida (ex.: `DATABASE_URL`), a aplicação não sobe e o log lista as variáveis com problema, sem exibir os valores. Configurações que só degradam recursos (ex.: segredo do Auth.js ausente) geram aviso (`getEnvWarnings`).

- `lib/env/schema.ts`: schemas e funções puras (`parseServerEnv`, `parseLogEnv`, `parsePublicEnv`, `resolveServerUrl`), testáveis de forma isolada.
- `lib/env/server.ts`: `env` tipado e `SERVER_URL`. Uso exclusivo no servidor (`server-only`).
- `lib/env/public.ts`: `publicEnv` com as variáveis `NEXT_PUBLIC_*`, seguro também para o cliente.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | String de conexão PostgreSQL usada pela aplicação, pelo Prisma CLI e pelo seed |
| `AUTH_SECRET` | em produção | Chave de assinatura/criptografia dos JWTs do Auth.js (`npx auth secret`). `NEXTAUTH_SECRET` é aceita como alternativa legada. Ausente em produção, gera aviso na inicialização (o catálogo continua no ar, mas o login falha) |
| `AUTH_URL` | fora da Vercel | URL pública usada pelo Auth.js para montar redirects |
| `NEXT_PUBLIC_APP_NAME` | não | Nome exibido na interface (padrão `Prostore`) |
| `NEXT_PUBLIC_APP_DESCRIPTION` | não | Descrição usada nos metadados |
| `NEXT_PUBLIC_SERVER_URL` | em produção fora da Vercel | URL base para metadados. Na Vercel, usa `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` quando ausente. `http://localhost:3000` só é usado fora de produção |
| `LATEST_PRODUCTS_LIMIT` | não | Quantidade de produtos na home: inteiro de 1 a 50 (padrão `4`) |
| `LOG_LEVEL` | não | `fatal`, `error`, `warn`, `info`, `debug` ou `trace` |
| `LOG_TO_FILE` | não | `true`/`false`: grava em arquivo (padrão `true`, exceto na Vercel e nos testes) |
| `LOG_DIR` | não | Diretório do arquivo de log (padrão `./logs`) |
| `LOG_PRETTY` | não | `true` força saída formatada no console em produção |
| `ALLOW_PRODUCTION_SEED` | não | `true` libera o seed com `NODE_ENV=production` |

## Arquitetura

```
.
├── app/                          # Rotas (App Router): Server Components por padrão
│   ├── (auth)/                   # Login e cadastro (layout centralizado)
│   │   ├── sign-in/page.tsx      # Composição declarativa: AuthPage + AuthForm + campos
│   │   └── sign-up/page.tsx
│   ├── (root)/                   # Loja (header + footer)
│   │   ├── page.tsx              # Home: produtos mais recentes (streaming + skeleton)
│   │   └── product/[slug]/       # Detalhe do produto, metadata dinâmica e not-found próprio
│   ├── api/auth/[...nextauth]/   # Handlers HTTP do Auth.js
│   ├── layout.tsx                # Layout raiz (fonte, tema, metadados)
│   ├── error.tsx                 # Fronteira de erro das rotas (retry + digest)
│   ├── global-error.tsx          # Fronteira de erro do layout raiz
│   └── loading.tsx / not-found.tsx
├── components/
│   ├── ui/                       # Primitivos shadcn/Base UI (gerados; evitar edição manual)
│   └── shared/
│       ├── form/                 # Módulo genérico de formulários (ver abaixo)
│       ├── feedback/             # EmptyState, LoadingState, ErrorState, Skeleton
│       ├── auth/                 # AuthPage, AuthCard, AuthForm, AuthFooterLink, RedirectIfAuthenticated
│       ├── header/               # Header, menu, alternância de tema, botão do usuário
│       ├── footer/
│       └── product/              # ProductCard, ProductList, ProductImages, ProductPrice, StockBadge, skeletons
├── hooks/                        # useCallbackUrl, useMounted
├── lib/
│   ├── actions/                  # Server actions ("use server")
│   ├── data/                     # Consultas cacheadas ("use cache") e wrapper runQuery/paginação
│   ├── server/                   # Helpers de server actions (parseFormData, toActionFailure)
│   ├── env/                      # Validação de variáveis de ambiente (Zod)
│   ├── constants/                # Constantes, rotas (ROUTES, productPath) e campos dos formulários
│   ├── observability/            # Validação de env na inicialização, início do servidor, erros
│   ├── action-state.ts           # Construtores de ActionState (servidor e cliente)
│   ├── errors.ts                 # Tradução de erros em mensagens seguras (servidor)
│   ├── format.ts                 # Moeda, números, datas e slugs
│   ├── serialize.ts              # Prisma (Decimal/Date) → objeto plano tipado
│   ├── logger.ts                 # Logger Pino (getLogger, measure, maskEmail)
│   ├── utils.ts                  # cn e getSafeCallbackUrl (isomórficos)
│   └── validator.ts              # Schemas Zod
├── db/                           # Client Prisma (singleton, adapter Neon) e seed
├── prisma/                       # schema.prisma e migrations
├── tests/                        # Suíte Vitest (espelha lib/, hooks/ e components/)
├── types/                        # Product, ActionState, FormAction e extensão do Auth.js
├── auth.ts                       # Configuração do Auth.js
├── proxy.ts                      # Log de requisições e correlação (x-request-id)
├── instrumentation.ts            # Validação de env, início do servidor e erros não tratados
├── vitest.config.mts             # Configuração dos testes
└── prisma7.config.ts             # Configuração do Prisma CLI
```

### Fronteira servidor/cliente

Páginas, layouts e containers são Server Components. `"use client"` fica restrito aos módulos interativos: `ActionForm`, `SubmitButton`, `AuthForm`, `ProductImages`, `ModeToggle`, `ErrorState`, os `error.tsx` e os hooks. Módulos exclusivos de servidor (`auth.ts`, `db/prisma.ts`, `lib/env/server.ts`, `lib/errors.ts`, `lib/data/*`, `lib/server/*`) importam `server-only`, o que transforma um import acidental em componente cliente em erro de build. O `lib/logger.ts` é exceção: também é carregado pelo `proxy.ts` e pelo seed (`tsx`), fora do ambiente React Server.

### Módulos reutilizáveis

**Formulários (`components/shared/form/`).**

| Módulo | Responsabilidade |
|---|---|
| `ActionForm` | Liga uma server action ao `useActionState`; renderiza campos a partir de configuração (`FormFieldConfig[]`), campos ocultos, botão, mensagem e rodapé; reaplica erros por campo e valores devolvidos pela action |
| `FormField` | `Label + Input` com `aria-invalid`, `aria-describedby`, descrição e erro vinculados |
| `SubmitButton` | Botão de envio com estado pendente (`useFormStatus`), `aria-busy` e rótulo alternativo |
| `FormMessage` | Mensagem geral da action (`role="alert"` para erro, `role="status"` para sucesso) |

Novo formulário: declare os campos (como em `lib/constants/auth-forms.ts`), escreva a server action retornando `ActionState<Campo>` com `parseFormData` + `toActionFailure` e renderize `<ActionForm action={...} fields={...} submitLabel="..." />`.

**Server actions (`lib/server/action.ts`).** `parseFormData(schema, formData, fields)` lê e valida o `FormData` com Zod e, em caso de falha, devolve um `ActionState` com `fieldErrors` e os valores não sensíveis (senhas e tokens nunca voltam ao cliente). `toActionFailure(error, { log, logMessage })` relança erros de controle do Next.js (`redirect`, `notFound`), registra o erro com stack trace e devolve uma mensagem segura via `formatError`.

**Consultas (`lib/data/`).** `runQuery(nome, fn, contexto)` registra a duração (`durationMs`) e falhas de cada consulta; `toPagination({ page, pageSize })` normaliza paginação para `skip`/`take`. As consultas de produto usam `select` explícito, `"use cache"`, `cacheLife("minutes")` e a tag `products` (para invalidação com `revalidateTag`), e devolvem `Product` serializado por `serialize()`.

**Interface.** `EmptyState`, `LoadingState` (`role="status"`), `ErrorState` (mensagem genérica + `digest` + `retry`), `Skeleton`, `ProductListSkeleton`, `ProductDetailsSkeleton`, `StockBadge` e `ProductPrice` (valor completo anunciado a leitores de tela).

### Fluxos principais

**Catálogo.** A home e a página de produto renderizam os dados dentro de `<Suspense>` com skeletons, compatível com Cache Components/PPR. A página de produto gera `title`, `description` e Open Graph com `generateMetadata`, reaproveitando a mesma consulta em cache. Produto inexistente cai no `not-found.tsx` do segmento.

**Autenticação.**

1. `AuthPage` (Server Component) redireciona usuários já autenticados e renderiza o `AuthForm`, que injeta o `callbackUrl` validado da URL.
2. A server action (`signInWithCredentials` ou `signUpUser`) valida a entrada com `parseFormData`; o e-mail é normalizado (minúsculas, sem espaços).
3. No cadastro, a senha é gravada com hash bcrypt; e-mail duplicado é indicado no próprio campo.
4. `signIn("credentials")` executa o `authorize` em `auth.ts`, que valida novamente e compara a senha.
5. Os callbacks `jwt`/`session` propagam `id` e `role` para a sessão (tipados em `types/next-auth.d.ts`).
6. O redirecionamento aceita apenas caminhos internos (`getSafeCallbackUrl`), o que evita redirecionamentos abertos.

**Header.** `UserButton` lê a sessão no servidor dentro de `<Suspense>`, mantendo o restante do layout pré-renderizável.

## Testes

A suíte usa Vitest 5, React Testing Library e `@testing-library/jest-dom`, com ambiente `jsdom` (arquivos de servidor declaram `// @vitest-environment node`).

```bash
npm test                 # execução única
npm run test:watch       # modo observação
npm run test:coverage    # cobertura (relatório em coverage/, ignorado pelo Git)
```

| Pasta | Cobertura |
|---|---|
| `tests/lib/` | utilitários, formatação, serialização, erros, env, schemas, logger, helpers de action |
| `tests/lib/data/` | paginação, `runQuery` e consultas de produto (Prisma e `next/cache` mockados) |
| `tests/lib/actions/` | server actions de autenticação (Prisma, Auth.js e bcrypt mockados) |
| `tests/hooks/` | `useCallbackUrl`, `useMounted` |
| `tests/components/` | módulo de formulários, componentes de produto e de feedback |

Configuração: `vitest.config.mts` resolve o alias `@/`, substitui `server-only` por um módulo vazio e processa `next-auth` pelo Vite. `tests/setup.ts` registra os matchers do jest-dom e define variáveis mínimas (`DATABASE_URL` fictícia, logs só em nível `fatal` e sem arquivo). `tests/factories.ts` oferece `buildProduct()` e `buildFormData()`.

Componentes `async` (Server Components com dados) não são suportados pelo Vitest; sua lógica é coberta pelos testes das consultas e actions.

## Logs

O logger fica em `lib/logger.ts` (Pino) e é usado apenas no servidor. Cada módulo obtém um *child logger* com `getLogger("módulo")`, que adiciona o campo `module` (`auth`, `user.actions`, `data`, `prisma`, `http`, `server`, `seed`). O helper `measure(log, operação, fn)` registra a duração (`durationMs`, nível `debug`) e, em caso de falha, o erro com stack trace. As variáveis `LOG_*` são validadas por `parseLogEnv`.

### Destinos

| Destino | Formato | Quando |
|---|---|---|
| Console | Colorido e legível (pino-pretty) | Desenvolvimento, ou produção com `LOG_PRETTY=true` |
| Console | JSON (uma linha por evento) | Produção |
| `logs/app.log` | JSON (uma linha por evento) | Sempre que `LOG_TO_FILE` não for `false` (desativado por padrão na Vercel e nos testes) |

O diretório `logs/` é criado automaticamente e está no `.gitignore`. Não há rotação automática: em servidores próprios, configure `logrotate` (ou equivalente) para `logs/app.log`.

### O que é registrado

- **Requisições** (`proxy.ts`): método, caminho, se é prefetch ou server action, e um `requestId`. O identificador também é devolvido no cabeçalho `x-request-id`, o que permite correlacionar o log com a resposta.
- **Início do servidor** (`instrumentation.ts`): validação das variáveis de ambiente (falha registrada como `fatal`), versão do Node.js, PID, nível de log e caminho do arquivo.
- **Erros não tratados** (`instrumentation.ts`, `onRequestError`): erros de renderização, rotas, server actions e proxy, com stack trace, `digest`, rota e tipo de renderização.
- **Autenticação**: tentativas de login (sucesso e falha), campos que falharam na validação (sem valores), cadastro, e-mail duplicado e logout.
- **Banco**: avisos e erros emitidos pelo Prisma.
- **Consultas**: nome, parâmetros e duração de cada consulta (`debug`); falhas com stack trace (`error`).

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
- Server actions ficam em `lib/actions/*.actions.ts` com `"use server"`, usam `parseFormData`/`toActionFailure` e retornam `ActionState` em vez de lançar erros para a interface.
- Leituras de dados ficam em `lib/data/*.queries.ts`, passam por `runQuery` e devolvem objetos serializados.
- Links e redirecionamentos usam `ROUTES`/`productPath()` (`lib/constants/routes.ts`), nunca strings soltas.
- Variáveis de ambiente são lidas por `lib/env/*`, nunca diretamente via `process.env` nos módulos da aplicação.
- Código que depende de Node.js ou do Prisma não deve ser importado por componentes `"use client"` (protegido por `server-only`).
- Testes ficam em `tests/`, espelhando a estrutura do código.
- Os componentes em `components/ui/` são gerados pelo shadcn; customizações ficam em `components/shared/`.
- Componentes que leem cookies, cabeçalhos ou a sessão devem ficar dentro de `<Suspense>` e chamar `await connection()` antes de usar APIs não determinísticas (exigência de Cache Components).

## Banco de dados

```bash
npx prisma migrate dev --name <descricao>   # nova migration em desenvolvimento
npx prisma migrate deploy                   # aplicar migrations em produção
npx prisma studio                           # inspecionar dados
```

O client é gerado em `lib/generated/prisma` (ignorado pelo Git) a cada `npm install`.
