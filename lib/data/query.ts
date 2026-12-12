import "server-only";
import { getLogger, measure } from "@/lib/logger";

/**
 * Wrapper genérico para consultas ao banco: registra duração e erros
 * (com stack trace) de forma padronizada e relança a falha para que o
 * `error.tsx` mais próximo a trate.
 */

const log = getLogger("data");

export function runQuery<T>(
    name: string,
    fn: () => Promise<T>,
    context: Record<string, unknown> = {}
): Promise<T> {
    return measure(log, name, fn, context);
}

export type PaginationInput = {
    page?: number;
    pageSize?: number;
};

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

/**
 * Normaliza parâmetros de paginação (página ≥ 1, tamanho entre 1 e
 * `MAX_PAGE_SIZE`) e devolve `skip`/`take` prontos para o Prisma.
 */
export function toPagination({ page = 1, pageSize = DEFAULT_PAGE_SIZE }: PaginationInput = {}) {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
    const safeSize = Number.isFinite(pageSize)
        ? Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize)))
        : DEFAULT_PAGE_SIZE;

    return {
        page: safePage,
        pageSize: safeSize,
        skip: (safePage - 1) * safeSize,
        take: safeSize,
    };
}
