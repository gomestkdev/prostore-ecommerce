import type { ActionState, FieldErrors } from "@/types";

/**
 * Construtores de `ActionState`, seguros para servidor e cliente.
 */

export const initialActionState: ActionState<never> = {
    success: false,
    message: "",
};

export function actionSuccess<TField extends string = string>(message: string): ActionState<TField> {
    return { success: true, message };
}

export function actionFailure<TField extends string = string>(
    message: string,
    extras: { fieldErrors?: FieldErrors<TField>; values?: Partial<Record<TField, string>> } = {}
): ActionState<TField> {
    return { success: false, message, ...extras };
}

/** Primeira mensagem de erro de um campo, se houver. */
export function getFieldError<TField extends string>(
    state: ActionState<TField>,
    field: TField
): string | undefined {
    return state.fieldErrors?.[field]?.[0];
}
