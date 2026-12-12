import { z } from "zod";

/**
 * Schemas and pure functions that validate environment variables.
 * They never read `process.env` directly: the source is a parameter, so they
 * can be tested in isolation. Consumers are `lib/env/server.ts` (server) and
 * `lib/env/public.ts` (client and server).
 */

export const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace"] as const;

export type EnvSource = Record<string, string | undefined>;

/** `next build` phase; runtime-only secrets may still be missing here. */
const PRODUCTION_BUILD_PHASE = "phase-production-build";

const DEV_SERVER_URL = "http://localhost:3000";

/** Optional string: empty values (`VAR=`) are treated as missing. */
const optionalString = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().optional()
);

/** Boolean written as text (`"true"`/`"false"`); missing → `undefined`. */
const optionalBoolean = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.enum(["true", "false"]).transform((value) => value === "true").optional()
);

/** Optional absolute http(s) URL; empty values are treated as missing. */
const optionalUrl = z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.url({ protocol: /^https?$/, error: "Must be an absolute http(s) URL." }).optional()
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

/** Subset used by the logger (also loaded by scripts outside Next.js, such as the seed). */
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
        // Optional: Auth.js infers the URL on Vercel and behind proxies (`trustHost`).
        AUTH_URL: optionalUrl,

        LATEST_PRODUCTS_LIMIT: z.coerce.number().int().positive().max(50).default(4),
    })
    .transform((env) => ({
        ...env,
        isProduction: env.NODE_ENV === "production",
        isVercel: Boolean(env.VERCEL),
    }));

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Settings that do not prevent the app from serving pages but degrade
 * features (e.g. without a secret, sign-in fails). They are logged as
 * startup warnings instead of aborting the server, so a pending provider
 * setting does not take the public catalog down.
 */
export function getEnvWarnings(env: ServerEnv): string[] {
    const warnings: string[] = [];
    const isRuntimeProduction = env.isProduction && env.NEXT_PHASE !== PRODUCTION_BUILD_PHASE;

    if (isRuntimeProduction && !env.AUTH_SECRET && !env.NEXTAUTH_SECRET) {
        warnings.push("AUTH_SECRET (or legacy NEXTAUTH_SECRET) is not set: authentication will fail in production.");
    }

    return warnings;
}

/** Formats validation issues into a readable message, without exposing values. */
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

/** Validates server variables; throws a descriptive error when invalid. */
export function parseServerEnv(source: EnvSource): ServerEnv {
    return parseWith(serverEnvSchema, source);
}

/** Validates the logger variables only. */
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
 * Resolves the public application URL. Order: `NEXT_PUBLIC_SERVER_URL` →
 * Vercel production domain → Vercel deployment URL. The development address
 * (`localhost`) is only used outside production.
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

/** Public variables with defaults (never throws, so it is safe in client bundles). */
export function parsePublicEnv(source: PublicEnvSource): PublicEnv {
    return {
        APP_NAME: source.NEXT_PUBLIC_APP_NAME?.trim() || DEFAULT_APP_NAME,
        APP_DESCRIPTION: source.NEXT_PUBLIC_APP_DESCRIPTION?.trim() || DEFAULT_APP_DESCRIPTION,
    };
}
