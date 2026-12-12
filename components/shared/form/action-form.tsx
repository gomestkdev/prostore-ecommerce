"use client";

import { useActionState, type ReactNode } from "react";
import FormField from "@/components/shared/form/form-field";
import FormMessage from "@/components/shared/form/form-message";
import SubmitButton from "@/components/shared/form/submit-button";
import { initialActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";
import type { ActionState, FormAction, FormFieldConfig } from "@/types";

export type ActionFormProps<TField extends string> = {
    /** Server action compatible with `useActionState`. */
    action: FormAction<TField>;
    fields: readonly FormFieldConfig<TField>[];
    submitLabel: ReactNode;
    pendingLabel?: ReactNode;
    /** Extra hidden fields (e.g. `callbackUrl`). */
    hiddenFields?: Record<string, string>;
    /** Content rendered after the message (helper links, etc.). */
    footer?: ReactNode;
    className?: string;
};

/**
 * Generic, configuration-driven form: binds a server action to
 * `useActionState` and renders the fields, a submit button with pending
 * state and the result message. Per-field errors and non-sensitive values
 * returned by the action are re-applied automatically.
 */
export default function ActionForm<TField extends string>({
    action,
    fields,
    submitLabel,
    pendingLabel,
    hiddenFields,
    footer,
    className,
}: ActionFormProps<TField>) {
    const [state, formAction] = useActionState<ActionState<TField>, FormData>(
        action,
        initialActionState
    );

    return (
        <form action={formAction} className={cn("space-y-6", className)}>
            {hiddenFields &&
                Object.entries(hiddenFields).map(([name, value]) => (
                    <input key={name} type="hidden" name={name} value={value} />
                ))}

            {fields.map(({ name, defaultValue, ...field }) => (
                <FormField
                    key={name}
                    name={name}
                    defaultValue={state.values?.[name] ?? defaultValue ?? ""}
                    errors={state.fieldErrors?.[name]}
                    {...field}
                />
            ))}

            <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>

            <FormMessage state={state} />

            {footer}
        </form>
    );
}
