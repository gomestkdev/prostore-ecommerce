import type { ActionState, FieldErrors } from "@/types";

/**
 * `ActionState` builders, safe for both server and client code.
 */

/** Initial state for `useActionState` (no message, no errors). */
export const initialActionState: ActionState<never> = {
    success: false,
    message: "",
};

/** Successful result with a user-facing message. */
export function actionSuccess<TField extends string = string>(message: string): ActionState<TField> {
    return { success: true, message };
}

/** Failed result with a safe message, optional per-field errors and echoed values. */
export function actionFailure<TField extends string = string>(
    message: string,
    extras: { fieldErrors?: FieldErrors<TField>; values?: Partial<Record<TField, string>> } = {}
): ActionState<TField> {
    return { success: false, message, ...extras };
}

/** First error message of a field, if any. */
export function getFieldError<TField extends string>(
    state: ActionState<TField>,
    field: TField
): string | undefined {
    return state.fieldErrors?.[field]?.[0];
}
