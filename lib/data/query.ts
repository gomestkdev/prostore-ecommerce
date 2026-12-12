import "server-only";
import { getLogger, measure, type MeasureOptions } from "@/lib/logger";

/**
 * Generic wrapper for database operations: logs duration and failures (with
 * stack trace) in a uniform way and rethrows, so the caller (service, action
 * or the nearest `error.tsx`) decides how to handle the error.
 */

const log = getLogger("data");

export function runQuery<T>(
    name: string,
    fn: () => Promise<T>,
    context: Record<string, unknown> = {},
    options: MeasureOptions = {}
): Promise<T> {
    return measure(log, name, fn, context, options);
}

export type PaginationInput = {
    page?: number;
    pageSize?: number;
};

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

/**
 * Normalizes pagination input (page ≥ 1, size between 1 and
 * `MAX_PAGE_SIZE`) and returns `skip`/`take` ready for Prisma.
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
