import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { Logger } from "pino";
import { z } from "zod";
import { actionFailure } from "@/lib/action-state";
import { formatError } from "@/lib/errors";
import type { ActionState, FieldErrors } from "@/types";

/**
 * Generic helpers for form server actions: `FormData` extraction and Zod
 * validation, plus uniform error translation.
 */

export const VALIDATION_ERROR_MESSAGE = "Please correct the highlighted fields.";

/** Fields whose values are never echoed back to the client. */
const SENSITIVE_FIELD_PATTERN = /password|secret|token/i;

type ParseSuccess<TData> = { success: true; data: TData };
type ParseFailure<TField extends string> = { success: false; state: ActionState<TField> };

/** Reads the given fields from a `FormData`; files and missing entries become `undefined`. */
export function readFormFields<TField extends string>(
    formData: FormData,
    fields: readonly TField[]
): Record<TField, string | undefined> {
    const values = {} as Record<TField, string | undefined>;

    for (const field of fields) {
        const value = formData.get(field);
        values[field] = typeof value === "string" ? value : undefined;
    }

    return values;
}

/** Drops sensitive fields (passwords, tokens) before echoing values to the client. */
export function pickSafeValues<TField extends string>(
    values: Record<TField, string | undefined>
): Partial<Record<TField, string>> {
    const safe: Partial<Record<TField, string>> = {};

    for (const [field, value] of Object.entries(values) as [TField, string | undefined][]) {
        if (value !== undefined && !SENSITIVE_FIELD_PATTERN.test(field)) {
            safe[field] = value;
        }
    }

    return safe;
}

/** Converts a `ZodError` into per-field errors (known fields only). */
export function toFieldErrors<TField extends string>(
    error: z.ZodError,
    fields: readonly TField[]
): FieldErrors<TField> {
    const fieldErrors: FieldErrors<TField> = {};

    for (const issue of error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && (fields as readonly string[]).includes(field)) {
            const key = field as TField;
            (fieldErrors[key] ??= []).push(issue.message);
        }
    }

    return fieldErrors;
}

/**
 * Validates the `fields` of a `FormData` with `schema`. On failure, returns a
 * ready-to-use `ActionState` with per-field errors and non-sensitive values.
 */
export function parseFormData<TSchema extends z.ZodType, TField extends string>(
    schema: TSchema,
    formData: FormData,
    fields: readonly TField[]
): ParseSuccess<z.output<TSchema>> | ParseFailure<TField> {
    const raw = readFormFields(formData, fields);
    const result = schema.safeParse(raw);

    if (result.success) {
        return { success: true, data: result.data };
    }

    return {
        success: false,
        state: actionFailure<TField>(VALIDATION_ERROR_MESSAGE, {
            fieldErrors: toFieldErrors(result.error, fields),
            values: pickSafeValues(raw),
        }),
    };
}

type FailureOptions<TField extends string> = {
    log: Logger;
    /** Log message for unexpected errors. */
    logMessage: string;
    context?: Record<string, unknown>;
    values?: Partial<Record<TField, string>>;
};

/**
 * Handles an error caught in a server action: rethrows Next.js control-flow
 * errors (redirect, notFound), logs the error with its stack trace and
 * returns a safe message without internal details.
 */
export function toActionFailure<TField extends string>(
    error: unknown,
    { log, logMessage, context = {}, values }: FailureOptions<TField>
): ActionState<TField> {
    unstable_rethrow(error);

    log.error({ ...context, err: error }, logMessage);
    return actionFailure<TField>(formatError(error), { values });
}
