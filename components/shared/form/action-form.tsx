"use client";

import { useActionState, type ReactNode } from "react";
import FormField from "@/components/shared/form/form-field";
import FormMessage from "@/components/shared/form/form-message";
import SubmitButton from "@/components/shared/form/submit-button";
import type { FormFieldConfig } from "@/components/shared/form/types";
import { initialActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";
import type { ActionState, FormAction } from "@/types";

export type ActionFormProps<TField extends string> = {
    /** Server action compatível com `useActionState`. */
    action: FormAction<TField>;
    fields: readonly FormFieldConfig<TField>[];
    submitLabel: ReactNode;
    pendingLabel?: ReactNode;
    /** Campos ocultos adicionais (ex.: `callbackUrl`). */
    hiddenFields?: Record<string, string>;
    /** Conteúdo após a mensagem (links auxiliares etc.). */
    footer?: ReactNode;
    className?: string;
};

/**
 * Formulário genérico orientado a configuração: liga uma server action ao
 * `useActionState`, renderiza os campos, o botão de envio com estado pendente
 * e a mensagem de retorno. Erros por campo e valores não sensíveis devolvidos
 * pela action são reaplicados automaticamente.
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
