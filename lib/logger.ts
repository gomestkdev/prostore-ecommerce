import fs from "node:fs";
import path from "node:path";
import pino, { type DestinationStream, type Level, type Logger, type StreamEntry } from "pino";
import pretty from "pino-pretty";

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
 * Uso exclusivo no servidor (depende de `node:fs`).
 */

const LOG_LEVELS: readonly Level[] = ["fatal", "error", "warn", "info", "debug", "trace"];

const isProduction = process.env.NODE_ENV === "production";

function resolveLevel(): Level {
    const configured = process.env.LOG_LEVEL?.toLowerCase();
    if (configured && (LOG_LEVELS as readonly string[]).includes(configured)) {
        return configured as Level;
    }
    return isProduction ? "info" : "debug";
}

function isFileLoggingEnabled(): boolean {
    if (process.env.LOG_TO_FILE !== undefined) {
        return process.env.LOG_TO_FILE === "true";
    }
    return !process.env.VERCEL;
}

const level = resolveLevel();
const logDirectory = process.env.LOG_DIR ?? path.join(process.cwd(), "logs");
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
    if (isProduction && process.env.LOG_PRETTY !== "true") {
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
    if (!isFileLoggingEnabled()) {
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
                env: process.env.NODE_ENV ?? "development",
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
