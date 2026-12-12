<div align="center">

[🇺🇸 English](./README.md) · [🇧🇷 Português (Brasil)](./README.pt-BR.md) · **🇪🇸 Español**

</div>

# Prostore

Tienda en línea construida con Next.js 16 (App Router), React 19, Prisma 7 sobre PostgreSQL (Neon) y Auth.js v5.

## Contenido

- [Stack](#stack)
- [Requisitos previos](#requisitos-previos)
- [Instalación](#instalación)
- [Scripts](#scripts)
- [Variables de entorno](#variables-de-entorno)
- [Arquitectura](#arquitectura)
- [Módulos reutilizables](#módulos-reutilizables)
- [Flujos principales](#flujos-principales)
- [Pruebas](#pruebas)
- [Logs](#logs)
- [Artefactos locales (`artefatos/`)](#artefactos-locales-artefatos)
- [Convenciones](#convenciones)
- [Base de datos](#base-de-datos)

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Cache Components, Partial Prefetching) |
| Interfaz | React 19, Tailwind CSS 4, componentes shadcn sobre Base UI, lucide-react, next-themes |
| Autenticación | Auth.js v5 (`next-auth`), sesión JWT, proveedor Credentials, `@auth/prisma-adapter` |
| Persistencia | PostgreSQL (Neon) mediante Prisma ORM 7 con el driver adapter `@prisma/adapter-neon` |
| Validación | Zod 4 |
| Logs | Pino 10 + pino-pretty |
| Calidad | TypeScript 5 (`strict`), ESLint 9 (`eslint-config-next`), Vitest 5 + React Testing Library |

## Requisitos previos

- Node.js 22 LTS o superior (declarado en `engines` en `package.json`; Next.js 16 exige como mínimo 20.9 y Vercel ya no ejecuta Node.js 20)
- npm 10 o superior
- Una base de datos PostgreSQL accesible (recomendado: Neon)

## Instalación

```bash
git clone <url-del-repositorio> prostore
cd prostore
npm install            # ejecuta `prisma generate` en el postinstall
cp .env.example .env   # complete las variables (ver más abajo)
npx prisma migrate deploy
npm run seed-prisma    # opcional: inserta productos y usuarios de ejemplo
npm run dev
```

La aplicación queda disponible en <http://localhost:3000>.

Usuarios creados por el seed (solo para desarrollo):

| Correo | Contraseña | Rol |
|---|---|---|
| `admin@example.com` | `123456` | admin |
| `user@example.com` | `123456` | user |

> El seed **elimina** todos los usuarios, sesiones y productos antes de insertar los datos de ejemplo. Con `NODE_ENV=production` se niega a ejecutarse, salvo que `ALLOW_PRODUCTION_SEED=true`.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` | Build de producción (incluye verificación de tipos) |
| `npm run start` | Servidor de producción a partir del build |
| `npm run lint` | ESLint en todo el proyecto |
| `npm run typecheck` | Verificación de tipos aislada (`tsc --noEmit`) |
| `npm test` | Suite de pruebas (Vitest, ejecución única) |
| `npm run test:watch` | Pruebas en modo observación |
| `npm run test:coverage` | Pruebas con informe de cobertura en `coverage/` |
| `npm run seed-prisma` | Recrea los datos de ejemplo (`db/seed.ts`) |
| `npx prisma migrate dev` | Crea/aplica migraciones en desarrollo |

## Variables de entorno

La plantilla completa está en [`.env.example`](.env.example). Nunca versione el archivo `.env`.

Las variables se validan con Zod en `lib/env/` al cargar los módulos y de nuevo al iniciar el servidor (`instrumentation.ts`). Si falta una variable imprescindible o es inválida (p. ej. `DATABASE_URL`), la aplicación no arranca y el log enumera las variables con problemas sin mostrar sus valores. Las configuraciones que solo degradan funciones (p. ej. falta `AUTH_SECRET`) generan una **advertencia** al iniciar (`getEnvWarnings`) en lugar de abortar el servidor; durante `next build` la advertencia se omite.

- `lib/env/schema.ts`: esquemas y funciones puras (`parseServerEnv`, `parseLogEnv`, `parsePublicEnv`, `resolveServerUrl`), comprobables de forma aislada.
- `lib/env/server.ts`: `env` tipado y `SERVER_URL`. Uso exclusivo en el servidor (`server-only`).
- `lib/env/public.ts`: `publicEnv` con las variables `NEXT_PUBLIC_*`, seguro también en el cliente.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `DATABASE_URL` | sí | Cadena de conexión PostgreSQL usada por la aplicación, el Prisma CLI y el seed |
| `AUTH_SECRET` | en producción | Clave que firma/cifra los JWT de Auth.js (`npx auth secret`). Se acepta `NEXTAUTH_SECRET` como alternativa heredada. Si falta en producción se registra una advertencia al iniciar (el catálogo sigue en línea, pero el inicio de sesión falla) |
| `AUTH_URL` | no | URL pública absoluta (`http`/`https`) usada por Auth.js. Con `trustHost: true` se infiere de las cabeceras en Vercel y detrás de proxies inversos |
| `NEXT_PUBLIC_APP_NAME` | no | Nombre mostrado en la interfaz (por defecto `Prostore`) |
| `NEXT_PUBLIC_APP_DESCRIPTION` | no | Descripción usada en los metadatos |
| `NEXT_PUBLIC_SERVER_URL` | en producción fuera de Vercel | URL base para metadatos. En Vercel se usan `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` si falta. `http://localhost:3000` solo se usa fuera de producción |
| `LATEST_PRODUCTS_LIMIT` | no | Cantidad de productos en la portada: entero de 1 a 50 (por defecto `4`) |
| `LOG_LEVEL` | no | `fatal`, `error`, `warn`, `info`, `debug` o `trace` |
| `LOG_TO_FILE` | no | `true`/`false`: escribe `artefatos/logs/app.log` **solo en desarrollo local** (por defecto `true` en dev, `false` en pruebas). Se ignora en producción y en Vercel |
| `LOG_DIR` | no | Directorio del archivo de log en desarrollo (por defecto `./artefatos/logs`, creado automáticamente) |
| `LOG_PRETTY` | no | `true` fuerza salida formateada en la consola en producción |
| `ALLOW_PRODUCTION_SEED` | no | `true` permite ejecutar el seed con `NODE_ENV=production` |

## Arquitectura

La aplicación se organiza en capas con dependencias unidireccionales: cada capa solo conoce la capa inmediatamente inferior y los contratos compartidos.

```
 Navegador
    │  HTTP (página, server action, ruta de API)
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ proxy.ts           log de la petición + x-request-id                 │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ PRESENTACIÓN       app/ (rutas, layouts, metadata, error/not-found)  │
│                    components/shared/ (RSC + islas "use client")     │
└──────────────────────────────────────────────────────────────────────┘
    │ lectura (RSC)                         │ envío de formulario
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ ORQUESTACIÓN   lib/actions/*.actions.ts         │
    │                │                ("use server" + lib/server/)     │
    │                │ valida FormData → llama servicio → ActionState  │
    │                └─────────────────────────────────────────────────┘
    │                                       │
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ REGLAS DE NEGOCIO   lib/services/*.service.ts   │
    │                │ hash/compare de contraseña, política de nombre, │
    │                │ errores de dominio (ConflictError)              │◄── auth.ts
    │                └─────────────────────────────────────────────────┘   (Auth.js)
    ▼                                       │
┌──────────────────────────────────────────────────────────────────────┐
│ ACCESO A DATOS     lib/data/*.queries.ts                             │
│                    runQuery (duración/errores), select explícito,    │
│                    "use cache", serialización Decimal/Date → string  │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
 db/prisma.ts  →  PostgreSQL (Neon)

 CONTRATOS (todas las capas): lib/validator.ts (Zod + z.infer), types/
 TRANSVERSALES: lib/env/ (validación de entorno), lib/logger.ts, lib/errors.ts
```

| Carpeta | Capa | Responsabilidad |
|---|---|---|
| `app/` | Presentación | Rutas, layouts, metadata, `loading`/`error`/`not-found`. Server Components; obtienen datos solo mediante `lib/data/` |
| `components/shared/` | Presentación | Componentes reutilizables agrupados por dominio (`brand`, `form`, `feedback`, `auth`, `product`, `header`, `footer`, `navigation`) |
| `components/ui/` | Presentación | Primitivos shadcn/Base UI (generados; evitar edición manual) |
| `hooks/` | Presentación | Hooks de cliente (`useCallbackUrl`, `useMounted`) |
| `lib/actions/` | Orquestación | Server actions: validan la entrada, llaman a servicios/Auth.js y devuelven `ActionState` |
| `lib/server/` | Orquestación | Helpers genéricos de actions (`parseFormData`, `toActionFailure`) |
| `lib/services/` | Negocio | Reglas de dominio, sin acceso directo a Prisma |
| `lib/data/` | Datos | Lecturas/escrituras Prisma, caché, paginación y serialización |
| `lib/validator.ts`, `types/` | Contratos | Esquemas Zod, tipos derivados (`z.infer`) y tipos compartidos (`Product`, `AuthUser`, `ActionState`, `FormFieldConfig`) |
| `lib/env/` | Transversal | Validación de las variables de entorno |
| `lib/observability/`, `proxy.ts`, `instrumentation.ts` | Transversal | Logs de peticiones, arranque y errores no controlados |
| `lib/constants/` | Transversal | Constantes, rutas (`ROUTES`, `productPath`) y configuración declarativa de formularios |
| `db/` | Datos | Cliente Prisma (singleton, adapter Neon) y seed |
| `assets/` | Presentación | Archivos estáticos importados por el código (`assets/images/logo.svg`, `loader.gif`); el bundler genera URLs con hash |
| `public/` | Presentación | Solo archivos servidos por URL directa (`/images/sample-products/*`, `/images/banner-*.jpg`, referenciados por los datos del seed) |
| `tests/` | — | Suite Vitest que refleja la estructura del código |
| `artefatos/` | — | Informes, logs y análisis generados localmente (ignorado por Git) |

```
.
├── app/
│   ├── (auth)/sign-in, sign-up      # AuthPage + AuthForm + campos declarativos
│   ├── (root)/page.tsx              # Portada: productos más recientes (streaming + skeleton)
│   ├── (root)/product/[slug]/       # Detalle, metadata dinámica y not-found propio
│   ├── api/auth/[...nextauth]/      # Handlers HTTP de Auth.js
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
│   ├── env/                         # schema (funciones puras), server, public
│   ├── constants/                   # index, routes, auth-forms
│   ├── observability/               # validación de env, arranque del servidor, errores
│   └── action-state.ts, errors.ts, format.ts, serialize.ts, logger.ts, utils.ts, validator.ts
├── types/                           # tipos compartidos y extensión de Auth.js
├── auth.ts, proxy.ts, instrumentation.ts
├── assets/images/                   # importados por el código: logo.svg, loader.gif
├── public/images/                   # servidos por URL: productos de ejemplo y banners
├── db/, prisma/, tests/
└── artefatos/                       # solo local: relatorios/, logs/, analise_do_codigo/
```

### Frontera servidor/cliente

Páginas, layouts y contenedores son Server Components. `"use client"` se limita a los módulos interactivos: `ActionForm`, `SubmitButton`, `AuthForm`, `ProductImages`, `ModeToggle`, `ErrorState`, los `error.tsx` y los hooks. Los módulos exclusivos de servidor (`auth.ts`, `db/prisma.ts`, `lib/env/server.ts`, `lib/errors.ts`, `lib/data/*`, `lib/services/*`, `lib/server/*`) importan `server-only`, lo que convierte una importación accidental desde un componente cliente en un error de build. `lib/logger.ts` es la excepción: también lo cargan `proxy.ts` (runtime Node.js en Next.js 16) y el seed (`tsx`), fuera del entorno React Server. No importa `node:fs`; Pino crea el directorio de logs por sí mismo (`mkdir: true`).

## Módulos reutilizables

**Formularios (`components/shared/form/`).**

| Módulo | Responsabilidad |
|---|---|
| `ActionForm` | Conecta una server action con `useActionState`; renderiza campos a partir de configuración (`FormFieldConfig[]`), campos ocultos, botón, mensaje y pie; vuelve a aplicar los errores por campo y los valores devueltos por la action |
| `FormField` | `Label + Input` con `aria-invalid`, `aria-describedby`, descripción y error vinculados |
| `SubmitButton` | Botón de envío con estado pendiente (`useFormStatus`), `aria-busy` y etiqueta alternativa |
| `FormMessage` | Mensaje general de la action (`role="alert"` para errores, `role="status"` para éxito) |

Nuevo formulario:

1. Declare el esquema Zod en `lib/validator.ts` y derive los nombres de los campos (`schema.keyof().options`) y el tipo (`keyof z.infer<...>`).
2. Declare la configuración visual de los campos (`FormFieldConfig<Campo>[]`, como en `lib/constants/auth-forms.ts`).
3. Escriba la regla de negocio en `lib/services/` y el acceso a datos en `lib/data/`.
4. Escriba la server action que devuelve `ActionState<Campo>` con `parseFormData` + `toActionFailure`.
5. Renderice `<ActionForm action={...} fields={...} submitLabel="..." />`.

**Server actions (`lib/server/action.ts`).** `parseFormData(schema, formData, fields)` lee y valida el `FormData` con Zod y, si falla, devuelve un `ActionState` con `fieldErrors` y los valores no sensibles (las contraseñas y los tokens nunca vuelven al cliente). `toActionFailure(error, { log, logMessage })` vuelve a lanzar los errores de control de Next.js (`redirect`, `notFound`), registra el error con su stack trace y devuelve un mensaje seguro mediante `formatError`.

**Servicios (`lib/services/`).** Concentran las reglas de negocio y lanzan errores de dominio (`ConflictError`, con el campo afectado y un mensaje seguro), que las actions traducen a `fieldErrors`. Nunca acceden a Prisma directamente.

**Consultas (`lib/data/`).** `runQuery(nombre, fn, contexto, { isExpectedError })` registra la duración (`durationMs`) y los fallos de cada operación (los fallos esperados, como un correo duplicado, se registran como `warn` sin stack trace); `toPagination({ page, pageSize })` normaliza la paginación a `skip`/`take`. Las consultas de producto usan `select` explícito, `"use cache"`, `cacheLife("minutes")` y la etiqueta `products` (para invalidar con `revalidateTag`), y devuelven un `Product` serializado por `serialize()`.

**Interfaz.**

| Módulo | Responsabilidad |
|---|---|
| `AppLogo` | Logotipo de la aplicación con `alt` descriptivo y prioridad de carga configurable (cabecera, tarjeta de autenticación y 404) |
| `ButtonLink` | Enlace con aspecto de botón que conserva la semántica de enlace (úselo en lugar de `<Button render={<Link />}>`, que añade `role="button"`) |
| `EmptyState`, `LoadingState`, `ErrorState`, `Skeleton` | Estados vacío, de carga (`role="status"`) y de error (mensaje genérico + `digest` + `retry`), y bloques skeleton |
| `ProductGrid` | Cuadrícula responsiva de 1 a 4 columnas, compartida por la lista de productos y su skeleton |
| `ProductCard`, `ProductList`, `ProductImages` | Tarjeta, lista con estado vacío y galería con miniaturas accesibles (`aria-pressed`) |
| `ProductPrice`, `StockBadge` | Precio con el importe completo anunciado a lectores de pantalla y estado de stock |
| `ProductListSkeleton`, `ProductDetailsSkeleton` | Fallbacks de `Suspense` de las páginas del catálogo |

## Flujos principales

**Catálogo.** La portada y la página de producto renderizan sus datos dentro de `<Suspense>` con skeletons, compatible con Cache Components/PPR. La página de producto genera `title`, `description` y Open Graph con `generateMetadata`, reutilizando la misma consulta en caché. Un producto inexistente cae en el `not-found.tsx` del segmento.

**Autenticación.**

1. `AuthPage` (Server Component) redirige a los usuarios ya autenticados y renderiza el `AuthForm`, que inyecta el `callbackUrl` validado de la URL.
2. La server action (`signInWithCredentials` o `signUpUser`) valida la entrada con `parseFormData`; el correo se normaliza (minúsculas, sin espacios).
3. En el registro, `registerUser` (servicio) genera el hash bcrypt y lo guarda mediante `createUser` (datos); un correo duplicado se convierte en `ConflictError` y se señala en el propio campo.
4. `signIn("credentials")` ejecuta `authorizeCredentials` en `auth.ts`, que vuelve a validar el payload y delega en `verifyCredentials` (servicio) la búsqueda del usuario y la comparación de la contraseña. En el primer inicio de sesión, `replaceDefaultUserName` sustituye el nombre por defecto `NO_NAME` por el prefijo del correo.
5. Los callbacks `jwt`/`session` propagan `id` y `role` a la sesión (tipados en `types/next-auth.d.ts`).
6. Las redirecciones solo aceptan rutas internas (`getSafeCallbackUrl`), lo que evita redirecciones abiertas.
7. `trustHost: true` hace que Auth.js acepte el host reenviado por el proxy de Vercel (o un proxy inverso) sin exigir `AUTH_URL`.

**Cabecera.** `UserButton` lee la sesión en el servidor dentro de `<Suspense>`, manteniendo el resto del layout prerrenderizable.

## Pruebas

La suite usa Vitest 5, React Testing Library y `@testing-library/jest-dom` con el entorno `jsdom` (los archivos de servidor declaran `// @vitest-environment node`).

```bash
npm test                 # ejecución única
npm run test:watch       # modo observación
npm run test:coverage    # cobertura (informe en coverage/, ignorado por Git)
```

| Carpeta | Cobertura |
|---|---|
| `tests/lib/` | utilidades, formato, serialización, errores de dominio, env, esquemas, logger (destinos por entorno), helpers de action |
| `tests/lib/data/` | paginación, `runQuery` y consultas de producto y usuario (Prisma y `next/cache` simulados) |
| `tests/lib/services/` | reglas de usuario (consultas y bcrypt simulados) |
| `tests/lib/actions/` | server actions de autenticación (servicio y Auth.js simulados) |
| `tests/lib/observability/` | validación de env al arrancar y log de errores sin cabeceras sensibles |
| `tests/auth.test.ts`, `tests/proxy.test.ts` | configuración de Auth.js (`trustHost`, `authorize`, callbacks) y propagación de `x-request-id` |
| `tests/lib/env-modules.test.ts` | `lib/env/public.ts` y `lib/env/server.ts` cargados con entornos simulados (`vi.stubEnv` + `vi.resetModules`) |
| `tests/app/` | todos los archivos del App Router: layouts, inicio, página de producto (`generateMetadata`, estados de stock, `notFound()`), páginas de autenticación, route handler de Auth.js, `loading`, `error`, `global-error` y `not-found` |
| `tests/hooks/` | `useCallbackUrl`, `useMounted` |
| `tests/components/` | formularios, autenticación, marca, producto, feedback, navegación, cabecera/menú y Server Components asíncronos (invocados como funciones con `auth`/`connection` simulados) |

Configuración: `vitest.config.mts` resuelve el alias `@/` de forma nativa (`resolve.tsconfigPaths`), sustituye `server-only` por un módulo vacío y procesa `next-auth` con Vite. `tests/setup.ts` registra los matchers de jest-dom y define variables mínimas (`DATABASE_URL` ficticia, logs solo en nivel `fatal` y sin archivo). `tests/factories.ts` ofrece `buildProduct()` y `buildFormData()`.

React Testing Library no puede renderizar directamente Server Components asíncronos; las pruebas los invocan como funciones (`render(await UserButton())`) con las APIs de petición simuladas.

## Logs

El logger está en `lib/logger.ts` (Pino) y solo se usa en el servidor. Cada módulo obtiene un *child logger* con `getLogger("módulo")`, que añade el campo `module` (`auth`, `user.actions`, `user.service`, `data`, `prisma`, `http`, `server`, `seed`). El helper `measure(log, operación, fn)` registra la duración (`durationMs`, nivel `debug`) y, si falla, el error con su stack trace. Las variables `LOG_*` se validan con `parseLogEnv`.

### Destinos

| Destino | Formato | Cuándo |
|---|---|---|
| Consola | Coloreado y legible (pino-pretty) | Desarrollo, o producción con `LOG_PRETTY=true` |
| `stdout` | JSON (una línea por evento) | Producción (Vercel, `next start`, contenedores) |
| `artefatos/logs/app.log` | JSON (una línea por evento) | **Solo en desarrollo local**: `NODE_ENV !== "production"` y `!process.env.VERCEL` (se desactiva con `LOG_TO_FILE=false`; desactivado en pruebas) |

En producción la aplicación nunca escribe en el sistema de archivos, lo que evita `EROFS` en despliegues de solo lectura; la recolección queda a cargo de la plataforma (Vercel Logs, Docker, systemd). La decisión está aislada en la función pura `resolveLogTargets` (`lib/logger.ts`), cubierta por pruebas. El directorio `artefatos/logs/` se crea de forma recursiva en la primera escritura en desarrollo y figura en `.gitignore`.

### Qué se registra

- **Peticiones** (`proxy.ts`): método, ruta, si es un prefetch o una server action, y un `requestId`. El identificador también se devuelve en la cabecera `x-request-id`, lo que permite correlacionar logs y respuestas.
- **Arranque del servidor** (`instrumentation.ts`): validación de las variables de entorno (fallos registrados como `fatal`), versión de Node.js, PID, nivel de log y ruta del archivo (`null` cuando está desactivado).
- **Errores no controlados** (`instrumentation.ts`, `onRequestError`): errores de renderizado, rutas, server actions y proxy, con stack trace, `digest`, ruta y tipo de renderizado.
- **Autenticación** (`auth`, `user.actions`, `user.service`): intentos de inicio de sesión (éxito y fallo), campos que no superaron la validación (sin valores), registro, correo duplicado y cierre de sesión.
- **Base de datos** (`data`, `prisma`): nombre, parámetros no sensibles y duración de cada operación (`debug`); fallos esperados como `warn`; fallos inesperados con stack trace (`error`); advertencias y errores emitidos por Prisma.

### Protección de datos

- `password`, `confirmPassword`, los tokens y las cabeceras `cookie`/`authorization` se sustituyen por `[REDACTED]`.
- Los correos se registran enmascarados (`jo***@example.com`) mediante `maskEmail()`.
- Los mensajes de error mostrados al usuario pasan por `formatError()` (`lib/errors.ts`), que nunca expone detalles internos.

### Consultar el archivo

```bash
tail -f artefatos/logs/app.log | npx pino-pretty            # seguir, formateado
grep '"level":50' artefatos/logs/app.log | npx pino-pretty  # solo errores
grep '"requestId":"<id>"' artefatos/logs/app.log            # eventos de una petición
```

## Artefactos locales (`artefatos/`)

Todo lo que se genera localmente durante el desarrollo se guarda en una única carpeta, incluida en `.gitignore` (igual que `coverage/` y `.vercel/`) y nunca enviada al repositorio remoto:

| Carpeta | Contenido |
|---|---|
| `artefatos/relatorios/` | Diarios de campo e informes de auditoría/ejecución, numerados cronológicamente (`NN-descripcion-AAAA-MM-DD.md`) |
| `artefatos/logs/` | `app.log` de Pino en desarrollo local |
| `artefatos/analise_do_codigo/` | Dossier técnico del código fuente |

Los nombres de archivo usan solo ASCII en minúsculas, guiones o guiones bajos. ESLint ignora la carpeta. Las carpetas locales de herramientas (`.agents/`, `.claude/`, `.windsurf/`) y `skills-lock.json` también están excluidos de Git.

## Convenciones

- Las importaciones usan el alias `@/` (raíz del proyecto): primero paquetes externos, después módulos internos.
- Las server actions viven en `lib/actions/*.actions.ts` con `"use server"`, solo orquestan (validación, servicio, traducción de errores) y devuelven `ActionState` en lugar de lanzar errores a la interfaz.
- Las reglas de negocio viven en `lib/services/*.service.ts`; el acceso a Prisma vive en `lib/data/*.queries.ts`, siempre mediante `runQuery`, devolviendo objetos serializados. Páginas y componentes nunca importan `db/prisma`.
- Los tipos de formulario se derivan de los esquemas Zod (`z.infer`, `keyof`), nunca se redeclaran a mano.
- Los enlaces de navegación con aspecto de botón usan `ButtonLink`; el logotipo usa `AppLogo`; las cuadrículas de productos usan `ProductGrid`.
- Los archivos importados por el código van en `assets/`; `public/` solo contiene archivos que necesitan una URL fija.
- Los comentarios de código (JSDoc e inline) se escriben en inglés.
- Enlaces y redirecciones usan `ROUTES`/`productPath()` (`lib/constants/routes.ts`), nunca cadenas sueltas.
- Las variables de entorno se leen mediante `lib/env/*`, nunca directamente desde `process.env` en los módulos de la aplicación.
- El código que depende de Node.js o de Prisma no debe importarse desde componentes `"use client"` (protegido por `server-only`).
- Las pruebas viven en `tests/`, reflejando la estructura del código.
- Los componentes de `components/ui/` los genera shadcn; las personalizaciones van en `components/shared/`.
- Los componentes que leen cookies, cabeceras o la sesión deben estar dentro de `<Suspense>` y llamar a `await connection()` antes de usar APIs no deterministas (requisito de Cache Components).

## Base de datos

```bash
npx prisma migrate dev --name <descripcion>   # nueva migración en desarrollo
npx prisma migrate deploy                     # aplicar migraciones en producción
npx prisma studio                             # inspeccionar datos
```

El cliente se genera en `lib/generated/prisma` (ignorado por Git) en cada `npm install`.
