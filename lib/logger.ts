import path from "node:path";
import pino, { type DestinationStream, type Level, type Logger, type StreamEntry } from "pino";
import pretty from "pino-pretty";
import { parseLogEnv, type LogEnv } from "@/lib/env/schema";

/**
 * Structured application logger (Pino).
 *
 * Targets:
 *  - Console: pretty and colorized in development; one JSON line per event
 *    on `stdout` in production (force pretty output with `LOG_PRETTY=true`).
 *  - File: JSON lines in `${LOG_DIR}/app.log` (default `artefatos/logs/app.log`), only
 *    during local development (`NODE_ENV !== "production"` and not on
 *    Vercel). Production never touches the file system, which avoids
 *    `EROFS` on read-only deployments. `LOG_TO_FILE=false` disables the file
 *    locally; it is off by default in tests. The directory is created
 *    recursively on first write.
 *
 * Sensitive fields (passwords, tokens, cookies and the authorization header)
 * are replaced with `[REDACTED]` before anything is written.
 *
 * Server-only. It does not import `server-only` because it is also loaded
 * by scripts that run outside Next.js (e.g. `db/seed.ts`) and by `proxy.ts`
 * (Node.js runtime). It does not import `node:fs`: the log directory is
 * created by Pino itself (`mkdir: true`).
 */

const REDACTED_PATHS = [
    "password",
    "confirmPassword",
    "*.password",
    "*.confirmPassword",
    "token",
    "*.token",
    "accessToken",
    "refreshToken",
    "headers.cookie",
    "headers.authorization",
    "*.headers.cookie",
    "*.headers.authorization",
];

/** Default log directory, relative to the project root (git-ignored local artifacts). */
export const DEFAULT_LOG_DIR = path.join("artefatos", "logs");

/** Resolved logger configuration. */
export type LogTargets = {
    level: Level;
    /** Human-readable console output (pino-pretty) instead of JSON. */
    pretty: boolean;
    /** Absolute path of the log file, or `null` when file logging is disabled. */
    filePath: string | null;
};

/**
 * Decides level and destinations from the environment. Pure function, so
 * the production rules (stdout only, no file) can be tested in isolation.
 */
export function resolveLogTargets(logEnv: LogEnv, cwd: string = process.cwd()): LogTargets {
    const isProduction = logEnv.NODE_ENV === "production";
    const isLocalDevelopment = !isProduction && !logEnv.VERCEL;
    const writeFile = isLocalDevelopment && (logEnv.LOG_TO_FILE ?? logEnv.NODE_ENV !== "test");
    const directory = logEnv.LOG_DIR ?? path.join(cwd, DEFAULT_LOG_DIR);

    return {
        level: logEnv.LOG_LEVEL ?? (isProduction ? "info" : "debug"),
        pretty: !isProduction || logEnv.LOG_PRETTY === true,
        filePath: writeFile ? path.resolve(directory, "app.log") : null,
    };
}

const logEnv = parseLogEnv(process.env);
const targets = resolveLogTargets(logEnv);

/** Path of the active log file (`null` in production, on Vercel and in tests). */
export const LOG_FILE_PATH: string | null = targets.filePath;

function createConsoleStream(): DestinationStream {
    if (!targets.pretty) {
        return pino.destination({ dest: 1, sync: true });
    }

    return pretty({
        colorize: true,
        translateTime: "SYS:HH:MM:ss.l",
        ignore: "pid,hostname,app,env",
        sync: true,
    });
}

function createFileStream(filePath: string): DestinationStream | null {
    try {
        return pino.destination({ dest: filePath, sync: true, mkdir: true });
    } catch (error) {
        // Never crash the app because of logging: fall back to the console.
        const reason = error instanceof Error ? error.message : String(error);
        process.stderr.write(`[logger] Could not open ${filePath}; using console only. Reason: ${reason}\n`);
        return null;
    }
}

function createLogger(): Logger {
    const streams: StreamEntry[] = [{ level: targets.level, stream: createConsoleStream() }];

    const fileStream = targets.filePath ? createFileStream(targets.filePath) : null;
    if (fileStream) {
        streams.push({ level: targets.level, stream: fileStream });
    }

    return pino(
        {
            level: targets.level,
            base: {
                app: "prostore",
                env: logEnv.NODE_ENV,
            },
            timestamp: pino.stdTimeFunctions.isoTime,
            redact: { paths: REDACTED_PATHS, censor: "[REDACTED]" },
            serializers: { err: pino.stdSerializers.err },
        },
        pino.multistream(streams)
    );
}

/**
 * HMR re-evaluates modules in development; keeping the instance on the
 * global scope avoids opening a new file descriptor on every reload.
 */
const globalForLogger = globalThis as unknown as { appLogger?: Logger };

export const logger: Logger = globalForLogger.appLogger ?? createLogger();

if (logEnv.NODE_ENV !== "production") {
    globalForLogger.appLogger = logger;
}

/** Child logger tagged with the originating module (`module` field). */
export function getLogger(module: string): Logger {
    return logger.child({ module });
}

export type MeasureOptions = {
    /**
     * Identifies expected failures (e.g. unique constraint violations). They
     * are logged as `warn` without a stack trace instead of `error`.
     */
    isExpectedError?: (error: unknown) => boolean;
};

/**
 * Runs `fn`, logging its duration (`durationMs`) at debug level and, on
 * failure, the error with its stack trace at error level. The error is
 * always rethrown.
 */
export async function measure<T>(
    log: Logger,
    operation: string,
    fn: () => Promise<T>,
    context: Record<string, unknown> = {},
    { isExpectedError }: MeasureOptions = {}
): Promise<T> {
    const startedAt = performance.now();
    const elapsed = () => Math.round(performance.now() - startedAt);

    try {
        const result = await fn();
        log.debug({ ...context, operation, durationMs: elapsed() }, `${operation} completed`);
        return result;
    } catch (error) {
        if (isExpectedError?.(error)) {
            log.warn({ ...context, operation, durationMs: elapsed() }, `${operation} rejected`);
        } else {
            log.error({ ...context, operation, durationMs: elapsed(), err: error }, `${operation} failed`);
        }
        throw error;
    }
}

/**
 * Masks an e-mail for logging, keeping just enough for correlation:
 * `john.smith@example.com` → `jo***@example.com`.
 */
export function maskEmail(email: string | null | undefined): string {
    if (!email) {
        return "[unknown]";
    }

    const [localPart, domain] = email.split("@");
    if (!domain) {
        return "***";
    }

    return `${localPart.slice(0, 2)}***@${domain}`;
}
