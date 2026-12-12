import "server-only";
import { ZodError } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";

/**
 * Tradução de erros conhecidos em mensagens seguras para o usuário final.
 * Uso exclusivo no servidor (depende do client Prisma gerado).
 */

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

/**
 * Extrai o nome do campo que violou a restrição de unicidade.
 * O formato de `meta` varia: clients tradicionais expõem `meta.target`;
 * com driver adapters (Prisma 7) a informação fica em
 * `meta.driverAdapterError.cause.constraint.fields`.
 */
function getUniqueConstraintField(meta: unknown): string | undefined {
    if (!isRecord(meta)) {
        return undefined;
    }

    const { target } = meta;
    if (Array.isArray(target) && typeof target[0] === "string") {
        return target[0];
    }
    if (typeof target === "string") {
        return target;
    }

    const adapterError = meta.driverAdapterError;
    const cause = isRecord(adapterError) ? adapterError.cause : undefined;
    const constraint = isRecord(cause) ? cause.constraint : undefined;
    const fields = isRecord(constraint) ? constraint.fields : undefined;

    if (Array.isArray(fields) && typeof fields[0] === "string") {
        return fields[0];
    }

    return undefined;
}

/** Indica violação de restrição de unicidade (ex.: e-mail já cadastrado). */
export function isUniqueConstraintError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
    return (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
    );
}

function capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Converte um erro em mensagem exibível. Erros inesperados retornam uma
 * mensagem genérica para não expor detalhes internos; registre o erro
 * original no log antes de chamar esta função.
 */
export function formatError(error: unknown): string {
    if (error instanceof ZodError) {
        return error.issues.map((issue) => issue.message).join(" ");
    }

    if (isUniqueConstraintError(error)) {
        const field = getUniqueConstraintField(error.meta) ?? "Field";
        return `${capitalize(field)} already exists.`;
    }

    return GENERIC_ERROR_MESSAGE;
}
