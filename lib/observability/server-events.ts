import type { Instrumentation } from "next";
import { getEnvWarnings, parseServerEnv } from "@/lib/env/schema";
import { LOG_FILE_PATH, getLogger, logger } from "@/lib/logger";

/**
 * Handlers de observabilidade do servidor, carregados por `instrumentation.ts`
 * apenas no runtime Node.js.
 */

const log = getLogger("server");

type RequestErrorArgs = Parameters<Instrumentation.onRequestError>;

/**
 * Valida as variáveis de ambiente na inicialização do servidor. Variáveis
 * inválidas ou ausentes que impedem o funcionamento (ex.: `DATABASE_URL`)
 * interrompem a inicialização; configurações que apenas degradam recursos
 * são registradas como aviso.
 */
export function validateEnvironment(): void {
    try {
        const env = parseServerEnv(process.env);
        for (const warning of getEnvWarnings(env)) {
            log.warn(warning);
        }
    } catch (error) {
        log.fatal({ err: error }, "Environment validation failed");
        throw error;
    }
}

export function logServerStart(): void {
    log.info(
        {
            nodeVersion: process.version,
            pid: process.pid,
            logLevel: logger.level,
            logFile: LOG_FILE_PATH,
        },
        "Server instance started"
    );
}

export function logRequestError(...[error, request, context]: RequestErrorArgs): void {
    const digest =
        typeof error === "object" && error !== null && "digest" in error
            ? String(error.digest)
            : undefined;

    // Cabeçalhos não são registrados integralmente para não expor cookies de sessão.
    log.error(
        {
            err: error,
            digest,
            request: {
                method: request.method,
                path: request.path,
                requestId: request.headers["x-request-id"],
            },
            context: {
                routerKind: context.routerKind,
                routePath: context.routePath,
                routeType: context.routeType,
                renderSource: context.renderSource,
                revalidateReason: context.revalidateReason,
            },
        },
        "Unhandled server error"
    );
}
