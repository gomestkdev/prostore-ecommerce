import fs from "node:fs";
import path from "node:path";
import pino, { type DestinationStream, type Level, type Logger, type StreamEntry } from "pino";
import pretty from "pino-pretty";
import { parseLogEnv } from "@/lib/env/schema";

/**
 * Logger estruturado da aplicação (Pino).
 *
 * Destinos:
 *  - Console: formatado e colorido em desenvolvimento; JSON em produção
 *    (forçar formatação com `LOG_PRETTY=true`).
 *  - Arquivo: JSON, uma linha por evento, em `${LOG_DIR}/app.log`
 *    (padrão `logs/app.log`). Ativo por padrão, exceto na Vercel, cujo
 *    sistema de arquivos é somente leitura. Controle com `LOG_TO_FILE`.
 *
 * Campos sensíveis (senhas, tokens, cookies e cabeçalho de autorização)
 * são substituídos por `[REDACTED]` antes de qualquer escrita.
 *
 * Uso exclusivo no servidor (depende de `node:fs`). Não importa
 * `server-only` porque também é usado por scripts executados fora do
 * Next.js (ex.: `db/seed.ts`) e pelo `proxy.ts`.
 */

const logEnv = parseLogEnv(process.env);
const isProduction = logEnv.NODE_ENV === "production";
const isTest = logEnv.NODE_ENV === "test";

const level: Level = logEnv.LOG_LEVEL ?? (isProduction ? "info" : "debug");

/** Arquivo habilitado por padrão, exceto na Vercel (FS somente leitura) e nos testes. */
const fileLoggingEnabled = logEnv.LOG_TO_FILE ?? (!logEnv.VERCEL && !isTest);

const logDirectory = logEnv.LOG_DIR ?? path.join(process.cwd(), "logs");
export const LOG_FILE_PATH = path.join(logDirectory, "app.log");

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

function createConsoleStream(): DestinationStream {
    if (isProduction && !logEnv.LOG_PRETTY) {
        return pino.destination({ dest: 1, sync: true });
    }

    return pretty({
        colorize: true,
        translateTime: "SYS:HH:MM:ss.l",
        ignore: "pid,hostname,app,env",
        sync: true,
    });
}

function createFileStream(): DestinationStream | null {
    if (!fileLoggingEnabled) {
        return null;
    }

    try {
        fs.mkdirSync(logDirectory, { recursive: true });
        return pino.destination({ dest: LOG_FILE_PATH, sync: true });
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        process.stderr.write(
            `[logger] Não foi possível abrir ${LOG_FILE_PATH}; seguindo apenas com o console. Motivo: ${reason}\n`
        );
        return null;
    }
}

function createLogger(): Logger {
    const streams: StreamEntry[] = [{ level, stream: createConsoleStream() }];

    const fileStream = createFileStream();
    if (fileStream) {
        streams.push({ level, stream: fileStream });
    }

    return pino(
        {
            level,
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
 * Em desenvolvimento o HMR reavalia os módulos; manter a instância no
 * escopo global evita abrir um novo descritor de arquivo a cada recarga.
 */
const globalForLogger = globalThis as unknown as { appLogger?: Logger };

export const logger: Logger = globalForLogger.appLogger ?? createLogger();

if (!isProduction) {
    globalForLogger.appLogger = logger;
}

/** Logger filho identificado pelo módulo de origem (campo `module`). */
export function getLogger(module: string): Logger {
    return logger.child({ module });
}

/**
 * Executa `operation` registrando a duração (`durationMs`) em nível debug e,
 * em caso de falha, o erro com stack trace em nível error. O erro é relançado.
 */
export async function measure<T>(
    log: Logger,
    operation: string,
    fn: () => Promise<T>,
    context: Record<string, unknown> = {}
): Promise<T> {
    const startedAt = performance.now();

    try {
        const result = await fn();
        log.debug(
            { ...context, operation, durationMs: Math.round(performance.now() - startedAt) },
            `${operation} completed`
        );
        return result;
    } catch (error) {
        log.error(
            { ...context, operation, durationMs: Math.round(performance.now() - startedAt), err: error },
            `${operation} failed`
        );
        throw error;
    }
}

/**
 * Mascara um e-mail para registro em log, preservando apenas o suficiente
 * para correlação: `joao.silva@exemplo.com` → `jo***@exemplo.com`.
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
