import "server-only";
import { ZodError } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";

/**
 * Domain errors and translation of known errors into user-safe messages.
 * Server-only (depends on the generated Prisma client).
 */

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

/**
 * Domain error: the input conflicts with existing data (e.g. an e-mail that
 * is already registered). `field` names the offending input field and
 * `message` is safe to show to the user.
 */
export class ConflictError extends Error {
    readonly field: string;

    constructor(field: string, message: string) {
        super(message);
        this.name = "ConflictError";
        this.field = field;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

/**
 * Extracts the field that violated a unique constraint. The `meta` shape
 * varies: classic clients expose `meta.target`; with driver adapters
 * (Prisma 7) it lives in `meta.driverAdapterError.cause.constraint.fields`.
 */
export function getUniqueConstraintField(meta: unknown): string | undefined {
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

/** Whether the error is a unique constraint violation (e.g. duplicated e-mail). */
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
 * Converts an error into a displayable message. Unexpected errors return a
 * generic message so internal details never leak; log the original error
 * before calling this function.
 */
export function formatError(error: unknown): string {
    if (error instanceof ConflictError) {
        return error.message;
    }

    if (error instanceof ZodError) {
        return error.issues.map((issue) => issue.message).join(" ");
    }

    if (isUniqueConstraintError(error)) {
        const field = getUniqueConstraintField(error.meta) ?? "Field";
        return `${capitalize(field)} already exists.`;
    }

    return GENERIC_ERROR_MESSAGE;
}
