import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { Logger } from "pino";
import { z } from "zod";
import { actionFailure } from "@/lib/action-state";
import { formatError } from "@/lib/errors";
import type { ActionState, FieldErrors } from "@/types";

/**
 * Utilitários genéricos para server actions de formulário: extração e
 * validação de `FormData` com Zod e tradução uniforme de erros.
 */

export const VALIDATION_ERROR_MESSAGE = "Please correct the highlighted fields.";

/** Campos cujos valores nunca são devolvidos ao cliente. */
const SENSITIVE_FIELD_PATTERN = /password|secret|token/i;

type ParseSuccess<TData> = { success: true; data: TData };
type ParseFailure<TField extends string> = { success: false; state: ActionState<TField> };

/** Lê os campos informados de um `FormData`; arquivos e ausências viram `undefined`. */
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

/** Remove campos sensíveis (senhas, tokens) antes de devolver valores ao cliente. */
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

/** Converte um `ZodError` em erros por campo (apenas os campos conhecidos). */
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
 * Valida os `fields` de um `FormData` com `schema`. Em caso de falha, retorna
 * um `ActionState` pronto, com erros por campo e os valores não sensíveis.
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
    /** Mensagem do log para erros inesperados. */
    logMessage: string;
    context?: Record<string, unknown>;
    values?: Partial<Record<TField, string>>;
};

/**
 * Trata o erro capturado em uma server action: relança erros de controle do
 * Next.js (redirect, notFound), registra o erro com stack trace e devolve uma
 * mensagem segura, sem detalhes internos.
 */
export function toActionFailure<TField extends string>(
    error: unknown,
    { log, logMessage, context = {}, values }: FailureOptions<TField>
): ActionState<TField> {
    unstable_rethrow(error);

    log.error({ ...context, err: error }, logMessage);
    return actionFailure<TField>(formatError(error), { values });
}
