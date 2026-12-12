import { z } from "zod";

/**
 * Schemas e funções puras de validação das variáveis de ambiente.
 * Não leem `process.env` diretamente: recebem a fonte por parâmetro, o que
 * permite testá-las de forma isolada. Os pontos de consumo são
 * `lib/env/server.ts` (servidor) e `lib/env/public.ts` (cliente e servidor).
 */

export const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace"] as const;

export type EnvSource = Record<string, string | undefined>;

/** Fase do `next build`; nela, segredos de runtime ainda podem estar ausentes. */
const PRODUCTION_BUILD_PHASE = "phase-production-build";

const DEV_SERVER_URL = "http://localhost:3000";

/** String opcional: valores vazios (`VAR=`) são tratados como ausentes. */
const optionalString = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().optional()
);

/** Booleano declarado como texto (`"true"`/`"false"`); ausente → `undefined`. */
const optionalBoolean = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.enum(["true", "false"]).transform((value) => value === "true").optional()
);

const runtimeShape = {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    NEXT_PHASE: optionalString,
    VERCEL: optionalString,
};

const logShape = {
    LOG_LEVEL: z.preprocess(
        (value) => (typeof value === "string" && value.trim() !== "" ? value.trim().toLowerCase() : undefined),
        z.enum(LOG_LEVELS).optional()
    ),
    LOG_TO_FILE: optionalBoolean,
    LOG_DIR: optionalString,
    LOG_PRETTY: optionalBoolean,
};

/** Subconjunto usado pelo logger (também carregado por scripts fora do Next.js, como o seed). */
export const logEnvSchema = z.object({ ...runtimeShape, ...logShape });

export type LogEnv = z.infer<typeof logEnvSchema>;

export const serverEnvSchema = z
    .object({
        ...runtimeShape,
        ...logShape,

        DATABASE_URL: z
            .string({ error: "DATABASE_URL is required." })
            .trim()
            .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a PostgreSQL connection string."),

        AUTH_SECRET: optionalString,
        NEXTAUTH_SECRET: optionalString,

        LATEST_PRODUCTS_LIMIT: z.coerce.number().int().positive().max(50).default(4),
    })
    .transform((env) => ({
        ...env,
        isProduction: env.NODE_ENV === "production",
        isVercel: Boolean(env.VERCEL),
    }));

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Configurações que não impedem a aplicação de servir páginas, mas degradam
 * funcionalidades (ex.: sem segredo, o login falha). São registradas como
 * aviso na inicialização em vez de interromper o servidor, para que um
 * ajuste pendente no provedor não derrube o catálogo público.
 */
export function getEnvWarnings(env: ServerEnv): string[] {
    const warnings: string[] = [];
    const isRuntimeProduction = env.isProduction && env.NEXT_PHASE !== PRODUCTION_BUILD_PHASE;

    if (isRuntimeProduction && !env.AUTH_SECRET && !env.NEXTAUTH_SECRET) {
        warnings.push("AUTH_SECRET (or legacy NEXTAUTH_SECRET) is not set: authentication will fail in production.");
    }

    return warnings;
}

/** Formata os problemas de validação em uma mensagem legível, sem expor valores. */
export function formatEnvIssues(error: z.ZodError): string {
    return error.issues
        .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
        .join("\n");
}

function parseWith<T extends z.ZodType>(schema: T, source: EnvSource): z.output<T> {
    const result = schema.safeParse(source);

    if (!result.success) {
        throw new Error(`Invalid environment variables:\n${formatEnvIssues(result.error)}`);
    }

    return result.data;
}

/** Valida as variáveis do servidor; lança erro descritivo quando inválidas. */
export function parseServerEnv(source: EnvSource): ServerEnv {
    return parseWith(serverEnvSchema, source);
}

/** Valida apenas as variáveis do logger. */
export function parseLogEnv(source: EnvSource): LogEnv {
    return parseWith(logEnvSchema, source);
}

function withProtocol(host: string): string {
    return /^https?:\/\//.test(host) ? host : `https://${host}`;
}

export type PublicEnvSource = {
    NODE_ENV?: string;
    NEXT_PUBLIC_APP_NAME?: string;
    NEXT_PUBLIC_APP_DESCRIPTION?: string;
    NEXT_PUBLIC_SERVER_URL?: string;
    VERCEL_PROJECT_PRODUCTION_URL?: string;
    VERCEL_URL?: string;
};

/**
 * Resolve a URL pública da aplicação. Ordem: `NEXT_PUBLIC_SERVER_URL` →
 * domínio de produção da Vercel → URL do deployment da Vercel. O endereço
 * de desenvolvimento (`localhost`) só é usado fora de produção.
 */
export function resolveServerUrl(source: PublicEnvSource): string {
    const candidates = [
        source.NEXT_PUBLIC_SERVER_URL,
        source.VERCEL_PROJECT_PRODUCTION_URL,
        source.VERCEL_URL,
    ];

    for (const candidate of candidates) {
        const value = candidate?.trim();
        if (!value) {
            continue;
        }

        const url = withProtocol(value);
        if (!z.url().safeParse(url).success) {
            throw new Error(`Invalid public server URL: "${value}".`);
        }
        return url.replace(/\/+$/, "");
    }

    if (source.NODE_ENV === "production") {
        throw new Error(
            "NEXT_PUBLIC_SERVER_URL is required in production (or deploy on Vercel to infer it)."
        );
    }

    return DEV_SERVER_URL;
}

export const DEFAULT_APP_NAME = "Prostore";
export const DEFAULT_APP_DESCRIPTION = "A modern ecommerce store built with Next.js";

export type PublicEnv = {
    APP_NAME: string;
    APP_DESCRIPTION: string;
};

export function parsePublicEnv(source: PublicEnvSource): PublicEnv {
    return {
        APP_NAME: source.NEXT_PUBLIC_APP_NAME?.trim() || DEFAULT_APP_NAME,
        APP_DESCRIPTION: source.NEXT_PUBLIC_APP_DESCRIPTION?.trim() || DEFAULT_APP_DESCRIPTION,
    };
}
