import type { Instrumentation } from "next";
import { getEnvWarnings, parseServerEnv } from "@/lib/env/schema";
import { LOG_FILE_PATH, getLogger, logger } from "@/lib/logger";

/**
 * Server observability handlers, loaded by `instrumentation.ts` in the
 * Node.js runtime only.
 */

const log = getLogger("server");

type RequestErrorArgs = Parameters<Instrumentation.onRequestError>;

/**
 * Validates environment variables at server startup. Missing or invalid
 * variables the app cannot run without (e.g. `DATABASE_URL`) abort startup;
 * settings that only degrade features are logged as warnings.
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

/** Logs runtime details once per server instance. */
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

/** Logs an unhandled request error with stack trace, digest and route context. */
export function logRequestError(...[error, request, context]: RequestErrorArgs): void {
    const digest =
        typeof error === "object" && error !== null && "digest" in error
            ? String(error.digest)
            : undefined;

    // Headers are not logged in full to avoid exposing session cookies.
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
