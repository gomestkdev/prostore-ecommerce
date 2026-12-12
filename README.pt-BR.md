<div align="center">

[🇺🇸 English](./README.md) · **🇧🇷 Português (Brasil)** · [🇪🇸 Español](./README.es.md)

</div>

# Prostore

Loja virtual construída com Next.js 16 (App Router), React 19, Prisma 7 sobre PostgreSQL (Neon) e Auth.js v5.

## Sumário

- [Stack](#stack)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Scripts](#scripts)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Arquitetura](#arquitetura)
- [Módulos reutilizáveis](#módulos-reutilizáveis)
- [Fluxos principais](#fluxos-principais)
- [Testes](#testes)
- [Logs](#logs)
- [Artefatos locais (`artefatos/`)](#artefatos-locais-artefatos)
- [Convenções](#convenções)
- [Banco de dados](#banco-de-dados)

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

- Node.js 22 LTS ou superior (declarado em `engines` no `package.json`; o Next.js 16 exige no mínimo 20.9 e a Vercel não executa mais Node.js 20)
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

As variáveis são validadas com Zod em `lib/env/` no carregamento dos módulos e novamente na inicialização do servidor (`instrumentation.ts`). Se uma variável indispensável estiver ausente ou inválida (ex.: `DATABASE_URL`), a aplicação não sobe e o log lista as variáveis com problema, sem exibir os valores. Configurações que só degradam recursos (ex.: `AUTH_SECRET` ausente) geram **aviso** na inicialização (`getEnvWarnings`) em vez de abortar o servidor; durante o `next build` esse aviso é suprimido.

- `lib/env/schema.ts`: schemas e funções puras (`parseServerEnv`, `parseLogEnv`, `parsePublicEnv`, `resolveServerUrl`), testáveis de forma isolada.
- `lib/env/server.ts`: `env` tipado e `SERVER_URL`. Uso exclusivo no servidor (`server-only`).
- `lib/env/public.ts`: `publicEnv` com as variáveis `NEXT_PUBLIC_*`, seguro também para o cliente.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | String de conexão PostgreSQL usada pela aplicação, pelo Prisma CLI e pelo seed |
| `AUTH_SECRET` | em produção | Chave de assinatura/criptografia dos JWTs do Auth.js (`npx auth secret`). `NEXTAUTH_SECRET` é aceita como alternativa legada. Ausente em produção, gera aviso na inicialização (o catálogo continua no ar, mas o login falha) |
| `AUTH_URL` | não | URL pública absoluta (`http`/`https`) usada pelo Auth.js. Com `trustHost: true`, é inferida dos cabeçalhos na Vercel e atrás de proxy reverso |
| `NEXT_PUBLIC_APP_NAME` | não | Nome exibido na interface (padrão `Prostore`) |
| `NEXT_PUBLIC_APP_DESCRIPTION` | não | Descrição usada nos metadados |
| `NEXT_PUBLIC_SERVER_URL` | em produção fora da Vercel | URL base para metadados. Na Vercel, usa `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` quando ausente. `http://localhost:3000` só é usado fora de produção |
| `LATEST_PRODUCTS_LIMIT` | não | Quantidade de produtos na home: inteiro de 1 a 50 (padrão `4`) |
| `LOG_LEVEL` | não | `fatal`, `error`, `warn`, `info`, `debug` ou `trace` |
| `LOG_TO_FILE` | não | `true`/`false`: grava `artefatos/logs/app.log` **somente em desenvolvimento local** (padrão `true` em dev, `false` nos testes). Ignorada em produção e na Vercel |
| `LOG_DIR` | não | Diretório do arquivo de log em desenvolvimento (padrão `./artefatos/logs`, criado automaticamente) |
| `LOG_PRETTY` | não | `true` força saída formatada no console em produção |
| `ALLOW_PRODUCTION_SEED` | não | `true` libera o seed com `NODE_ENV=production` |

## Arquitetura

A aplicação é organizada em camadas com dependências unidirecionais: cada camada só conhece a camada imediatamente abaixo e os contratos compartilhados.

```
 Navegador
    │  HTTP (página, server action, rota de API)
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ proxy.ts           log da requisição + x-request-id                  │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ APRESENTAÇÃO       app/ (rotas, layouts, metadata, error/not-found)  │
│                    components/shared/ (RSC + ilhas "use client")     │
└──────────────────────────────────────────────────────────────────────┘
    │ leitura (RSC)                         │ envio de formulário
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ ORQUESTRAÇÃO   lib/actions/*.actions.ts         │
    │                │                ("use server" + lib/server/)     │
    │                │ valida FormData → chama serviço → ActionState   │
    │                └─────────────────────────────────────────────────┘
    │                                       │
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ REGRAS DE NEGÓCIO   lib/services/*.service.ts   │
    │                │ hash/compare de senha, política de nome,        │
    │                │ erros de domínio (ConflictError)                │◄── auth.ts
    │                └─────────────────────────────────────────────────┘   (Auth.js)
    ▼                                       │
┌──────────────────────────────────────────────────────────────────────┐
│ ACESSO A DADOS     lib/data/*.queries.ts                             │
│                    runQuery (duração/erros), select explícito,       │
│                    "use cache", serialização Decimal/Date → string   │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
 db/prisma.ts  →  PostgreSQL (Neon)

 CONTRATOS (todas as camadas): lib/validator.ts (Zod + z.infer), types/
 TRANSVERSAIS: lib/env/ (validação de ambiente), lib/logger.ts, lib/errors.ts
```

| Pasta | Camada | Responsabilidade |
|---|---|---|
| `app/` | Apresentação | Rotas, layouts, metadata, `loading`/`error`/`not-found`. Server Components; buscam dados só via `lib/data/` |
| `components/shared/` | Apresentação | Componentes reutilizáveis por domínio (`brand`, `form`, `feedback`, `auth`, `product`, `header`, `footer`, `navigation`) |
| `components/ui/` | Apresentação | Primitivos shadcn/Base UI (gerados; evitar edição manual) |
| `hooks/` | Apresentação | Hooks de cliente (`useCallbackUrl`, `useMounted`) |
| `lib/actions/` | Orquestração | Server actions: validam entrada, chamam serviços/Auth.js e devolvem `ActionState` |
| `lib/server/` | Orquestração | Helpers genéricos de actions (`parseFormData`, `toActionFailure`) |
| `lib/services/` | Negócio | Regras de domínio, sem acesso direto ao Prisma |
| `lib/data/` | Dados | Consultas/escritas Prisma, cache, paginação e serialização |
| `lib/validator.ts`, `types/` | Contratos | Schemas Zod, tipos derivados (`z.infer`) e tipos compartilhados (`Product`, `AuthUser`, `ActionState`, `FormFieldConfig`) |
| `lib/env/` | Transversal | Validação das variáveis de ambiente |
| `lib/observability/`, `proxy.ts`, `instrumentation.ts` | Transversal | Logs de requisição, inicialização e erros não tratados |
| `lib/constants/` | Transversal | Constantes, rotas (`ROUTES`, `productPath`) e configuração declarativa dos formulários |
| `db/` | Dados | Client Prisma (singleton, adapter Neon) e seed |
| `assets/` | Apresentação | Arquivos estáticos importados pelo código (`assets/images/logo.svg`, `loader.gif`); o bundler gera URLs com hash |
| `public/` | Apresentação | Apenas arquivos servidos por URL direta (`/images/sample-products/*`, `/images/banner-*.jpg`, referenciados pelos dados do seed) |
| `tests/` | — | Suíte Vitest, espelhando a estrutura do código |
| `artefatos/` | — | Relatórios, logs e análises gerados localmente (ignorado pelo Git) |

```
.
├── app/
│   ├── (auth)/sign-in, sign-up      # AuthPage + AuthForm + campos declarativos
│   ├── (root)/page.tsx              # Home: produtos mais recentes (streaming + skeleton)
│   ├── (root)/product/[slug]/       # Detalhe, metadata dinâmica e not-found próprio
│   ├── api/auth/[...nextauth]/      # Handlers HTTP do Auth.js
│   └── layout, error, global-error, loading, not-found
├── components/shared/
│   ├── brand/                       # AppLogo
│   ├── form/                        # ActionForm, FormField, SubmitButton, FormMessage
│   ├── feedback/                    # EmptyState, LoadingState, ErrorState, Skeleton
│   ├── navigation/                  # ButtonLink
│   ├── auth/                        # AuthPage, AuthCard, AuthForm, AuthFooterLink, RedirectIfAuthenticated
│   ├── product/                     # ProductCard, ProductGrid, ProductList, ProductImages, ProductPrice, StockBadge, skeletons
│   └── header/, footer/
├── lib/
│   ├── actions/user.actions.ts      # signInWithCredentials, signUpUser, signOutUser
│   ├── services/user.service.ts     # registerUser, verifyCredentials, replaceDefaultUserName
│   ├── data/                        # product.queries, user.queries, query (runQuery/toPagination)
│   ├── server/action.ts             # parseFormData, toActionFailure
│   ├── env/                         # schema (funções puras), server, public
│   ├── constants/                   # index, routes, auth-forms
│   ├── observability/               # validação de env, início do servidor, erros
│   └── action-state.ts, errors.ts, format.ts, serialize.ts, logger.ts, utils.ts, validator.ts
├── types/                           # tipos compartilhados e extensão do Auth.js
├── auth.ts, proxy.ts, instrumentation.ts
├── assets/images/                   # importados pelo código: logo.svg, loader.gif
├── public/images/                   # servidos por URL: produtos de exemplo e banners
├── db/, prisma/, tests/
└── artefatos/                       # local: relatorios/, logs/, analise_do_codigo/
```

### Fronteira servidor/cliente

Páginas, layouts e containers são Server Components. `"use client"` fica restrito aos módulos interativos: `ActionForm`, `SubmitButton`, `AuthForm`, `ProductImages`, `ModeToggle`, `ErrorState`, os `error.tsx` e os hooks. Módulos exclusivos de servidor (`auth.ts`, `db/prisma.ts`, `lib/env/server.ts`, `lib/errors.ts`, `lib/data/*`, `lib/services/*`, `lib/server/*`) importam `server-only`, o que transforma um import acidental em componente cliente em erro de build. O `lib/logger.ts` é exceção: também é carregado pelo `proxy.ts` (runtime Node.js no Next.js 16) e pelo seed (`tsx`), fora do ambiente React Server. Ele não importa `node:fs`; o diretório de log é criado pelo próprio Pino (`mkdir: true`).

## Módulos reutilizáveis

**Formulários (`components/shared/form/`).**

| Módulo | Responsabilidade |
|---|---|
| `ActionForm` | Liga uma server action ao `useActionState`; renderiza campos a partir de configuração (`FormFieldConfig[]`), campos ocultos, botão, mensagem e rodapé; reaplica erros por campo e valores devolvidos pela action |
| `FormField` | `Label + Input` com `aria-invalid`, `aria-describedby`, descrição e erro vinculados |
| `SubmitButton` | Botão de envio com estado pendente (`useFormStatus`), `aria-busy` e rótulo alternativo |
| `FormMessage` | Mensagem geral da action (`role="alert"` para erro, `role="status"` para sucesso) |

Novo formulário:

1. Declare o schema Zod em `lib/validator.ts` e derive os nomes dos campos (`schema.keyof().options`) e o tipo (`keyof z.infer<...>`).
2. Declare a configuração visual dos campos (`FormFieldConfig<Campo>[]`, como em `lib/constants/auth-forms.ts`).
3. Escreva a regra de negócio em `lib/services/` e o acesso a dados em `lib/data/`.
4. Escreva a server action retornando `ActionState<Campo>` com `parseFormData` + `toActionFailure`.
5. Renderize `<ActionForm action={...} fields={...} submitLabel="..." />`.

**Server actions (`lib/server/action.ts`).** `parseFormData(schema, formData, fields)` lê e valida o `FormData` com Zod e, em caso de falha, devolve um `ActionState` com `fieldErrors` e os valores não sensíveis (senhas e tokens nunca voltam ao cliente). `toActionFailure(error, { log, logMessage })` relança erros de controle do Next.js (`redirect`, `notFound`), registra o erro com stack trace e devolve uma mensagem segura via `formatError`.

**Serviços (`lib/services/`).** Concentram as regras de negócio e lançam erros de domínio (`ConflictError`, com o campo afetado e mensagem segura), que as actions traduzem em `fieldErrors`. Não acessam o Prisma diretamente.

**Consultas (`lib/data/`).** `runQuery(nome, fn, contexto, { isExpectedError })` registra a duração (`durationMs`) e falhas de cada operação (falhas esperadas, como e-mail duplicado, viram `warn` sem stack trace); `toPagination({ page, pageSize })` normaliza paginação para `skip`/`take`. As consultas de produto usam `select` explícito, `"use cache"`, `cacheLife("minutes")` e a tag `products` (para invalidação com `revalidateTag`), e devolvem `Product` serializado por `serialize()`.

**Interface.**

| Módulo | Responsabilidade |
|---|---|
| `AppLogo` | Logo da aplicação com `alt` descritivo e prioridade de carregamento configurável (header, cartão de autenticação e 404) |
| `ButtonLink` | Link com aparência de botão que preserva a semântica de link (use-o em vez de `<Button render={<Link />}>`, que adiciona `role="button"`) |
| `EmptyState`, `LoadingState`, `ErrorState`, `Skeleton` | Estados vazios, de carregamento (`role="status"`), de erro (mensagem genérica + `digest` + `retry`) e blocos de esqueleto |
| `ProductGrid` | Grade responsiva de 1 a 4 colunas, compartilhada pela lista de produtos e pelo seu skeleton |
| `ProductCard`, `ProductList`, `ProductImages` | Cartão, lista com estado vazio e galeria com miniaturas acessíveis (`aria-pressed`) |
| `ProductPrice`, `StockBadge` | Preço com valor completo anunciado a leitores de tela e situação de estoque |
| `ProductListSkeleton`, `ProductDetailsSkeleton` | Fallbacks de `Suspense` das páginas de catálogo |

## Fluxos principais

**Catálogo.** A home e a página de produto renderizam os dados dentro de `<Suspense>` com skeletons, compatível com Cache Components/PPR. A página de produto gera `title`, `description` e Open Graph com `generateMetadata`, reaproveitando a mesma consulta em cache. Produto inexistente cai no `not-found.tsx` do segmento.

**Autenticação.**

1. `AuthPage` (Server Component) redireciona usuários já autenticados e renderiza o `AuthForm`, que injeta o `callbackUrl` validado da URL.
2. A server action (`signInWithCredentials` ou `signUpUser`) valida a entrada com `parseFormData`; o e-mail é normalizado (minúsculas, sem espaços).
3. No cadastro, `registerUser` (serviço) gera o hash bcrypt e grava via `createUser` (dados); e-mail duplicado vira `ConflictError` e é indicado no próprio campo.
4. `signIn("credentials")` executa `authorizeCredentials` em `auth.ts`, que valida novamente o payload e delega a `verifyCredentials` (serviço) a busca do usuário e a comparação da senha. No primeiro login, `replaceDefaultUserName` substitui o nome padrão `NO_NAME` pelo prefixo do e-mail.
5. Os callbacks `jwt`/`session` propagam `id` e `role` para a sessão (tipados em `types/next-auth.d.ts`).
6. O redirecionamento aceita apenas caminhos internos (`getSafeCallbackUrl`), o que evita *open redirect*.
7. `trustHost: true` faz o Auth.js aceitar o host informado pelo proxy da Vercel (ou proxy reverso), sem exigir `AUTH_URL`.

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
| `tests/lib/` | utilitários, formatação, serialização, erros de domínio, env, schemas, logger (destinos por ambiente), helpers de action |
| `tests/lib/data/` | paginação, `runQuery` e consultas de produto e usuário (Prisma e `next/cache` mockados) |
| `tests/lib/services/` | regras de usuário (consultas e bcrypt mockados) |
| `tests/lib/actions/` | server actions de autenticação (serviço e Auth.js mockados) |
| `tests/lib/observability/` | validação de env na inicialização e log de erros sem cabeçalhos sensíveis |
| `tests/auth.test.ts`, `tests/proxy.test.ts` | configuração do Auth.js (`trustHost`, `authorize`, callbacks) e propagação de `x-request-id` |
| `tests/lib/env-modules.test.ts` | `lib/env/public.ts` e `lib/env/server.ts` carregados com ambientes simulados (`vi.stubEnv` + `vi.resetModules`) |
| `tests/app/` | todos os arquivos do App Router: layouts, home, página de produto (`generateMetadata`, estados de estoque, `notFound()`), páginas de autenticação, route handler do Auth.js, `loading`, `error`, `global-error` e `not-found` |
| `tests/hooks/` | `useCallbackUrl`, `useMounted` |
| `tests/components/` | formulários, autenticação, marca, produto, feedback, navegação, header/menu e Server Components assíncronos (invocados como função com `auth`/`connection` mockados) |

Configuração: `vitest.config.mts` resolve o alias `@/` nativamente (`resolve.tsconfigPaths`), substitui `server-only` por um módulo vazio e processa `next-auth` pelo Vite. `tests/setup.ts` registra os matchers do jest-dom e define variáveis mínimas (`DATABASE_URL` fictícia, logs só em nível `fatal` e sem arquivo). `tests/factories.ts` oferece `buildProduct()` e `buildFormData()`.

Server Components assíncronos não podem ser renderizados diretamente pelo React Testing Library; os testes os invocam como função (`render(await UserButton())`) com as APIs de requisição mockadas.

## Logs

O logger fica em `lib/logger.ts` (Pino) e é usado apenas no servidor. Cada módulo obtém um *child logger* com `getLogger("módulo")`, que adiciona o campo `module` (`auth`, `user.actions`, `user.service`, `data`, `prisma`, `http`, `server`, `seed`). O helper `measure(log, operação, fn)` registra a duração (`durationMs`, nível `debug`) e, em caso de falha, o erro com stack trace. As variáveis `LOG_*` são validadas por `parseLogEnv`.

### Destinos

| Destino | Formato | Quando |
|---|---|---|
| Console | Colorido e legível (pino-pretty) | Desenvolvimento, ou produção com `LOG_PRETTY=true` |
| `stdout` | JSON (uma linha por evento) | Produção (Vercel, `next start`, containers) |
| `artefatos/logs/app.log` | JSON (uma linha por evento) | **Somente em desenvolvimento local**: `NODE_ENV !== "production"` e `!process.env.VERCEL` (desligável com `LOG_TO_FILE=false`; desligado nos testes) |

Em produção a aplicação nunca escreve no sistema de arquivos, o que evita `EROFS` em ambientes somente leitura; a coleta fica a cargo da plataforma (Vercel Logs, Docker, systemd). A decisão está isolada na função pura `resolveLogTargets` (`lib/logger.ts`), coberta por testes. O diretório `artefatos/logs/` é criado de forma recursiva no primeiro registro em desenvolvimento e está no `.gitignore`.

### O que é registrado

- **Requisições** (`proxy.ts`): método, caminho, se é prefetch ou server action, e um `requestId`. O identificador também é devolvido no cabeçalho `x-request-id`, o que permite correlacionar o log com a resposta.
- **Início do servidor** (`instrumentation.ts`): validação das variáveis de ambiente (falha registrada como `fatal`), versão do Node.js, PID, nível de log e caminho do arquivo (`null` quando desativado).
- **Erros não tratados** (`instrumentation.ts`, `onRequestError`): erros de renderização, rotas, server actions e proxy, com stack trace, `digest`, rota e tipo de renderização.
- **Autenticação** (`auth`, `user.actions`, `user.service`): tentativas de login (sucesso e falha), campos que falharam na validação (sem valores), cadastro, e-mail duplicado e logout.
- **Banco de dados** (`data`, `prisma`): nome, parâmetros não sensíveis e duração de cada operação (`debug`); falhas esperadas como `warn`; falhas inesperadas com stack trace (`error`); avisos e erros emitidos pelo Prisma.

### Proteção de dados

- `password`, `confirmPassword`, tokens e os cabeçalhos `cookie`/`authorization` são substituídos por `[REDACTED]`.
- E-mails são registrados mascarados (`jo***@exemplo.com`) por meio de `maskEmail()`.
- Mensagens de erro exibidas ao usuário passam por `formatError()` (`lib/errors.ts`), que nunca expõe detalhes internos.

### Consultando o arquivo

```bash
tail -f artefatos/logs/app.log | npx pino-pretty            # acompanhar formatado
grep '"level":50' artefatos/logs/app.log | npx pino-pretty  # somente erros
grep '"requestId":"<id>"' artefatos/logs/app.log            # eventos de uma requisição
```

## Artefatos locais (`artefatos/`)

Tudo o que é gerado localmente durante o desenvolvimento fica em uma única pasta, listada no `.gitignore` (assim como `coverage/` e `.vercel/`) e nunca enviada ao repositório remoto:

| Pasta | Conteúdo |
|---|---|
| `artefatos/relatorios/` | Diários de campo e relatórios de auditoria/execução, numerados em ordem cronológica (`NN-descricao-AAAA-MM-DD.md`) |
| `artefatos/logs/` | `app.log` do Pino em desenvolvimento local |
| `artefatos/analise_do_codigo/` | Dossiê técnico do código-fonte |

Os nomes de arquivos usam apenas ASCII minúsculo, hífens ou underscores. O ESLint ignora a pasta. As pastas locais de ferramentas (`.agents/`, `.claude/`, `.windsurf/`) e o `skills-lock.json` também são ignorados pelo Git.

## Convenções

- Os imports usam o alias `@/` (raiz do projeto): primeiro pacotes externos, depois módulos internos.
- Server actions ficam em `lib/actions/*.actions.ts` com `"use server"`, apenas orquestram (validação, serviço, tradução de erro) e retornam `ActionState` em vez de lançar erros para a interface.
- Regras de negócio ficam em `lib/services/*.service.ts`; acesso ao Prisma fica em `lib/data/*.queries.ts`, sempre via `runQuery`, devolvendo objetos serializados. Páginas e componentes nunca importam `db/prisma`.
- Tipos de formulário derivam dos schemas Zod (`z.infer`, `keyof`), nunca são redeclarados manualmente.
- Links de navegação com aparência de botão usam `ButtonLink`; o logo usa `AppLogo`; grades de produto usam `ProductGrid`.
- Arquivos importados pelo código ficam em `assets/`; `public/` guarda apenas arquivos que precisam de URL fixa.
- Comentários de código (JSDoc e inline) são escritos em inglês.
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
