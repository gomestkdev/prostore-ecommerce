import type { FormFieldConfig } from "@/components/shared/form/types";
import type { SignInField, SignUpField } from "@/lib/actions/user.actions";

/** Configuração declarativa dos campos dos formulários de autenticação. */

const emailField = {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    required: true,
} as const satisfies FormFieldConfig<"email">;

export const SIGN_IN_FIELDS: readonly FormFieldConfig<SignInField>[] = [
    emailField,
    {
        name: "password",
        label: "Password",
        type: "password",
        autoComplete: "current-password",
        required: true,
    },
];

export const SIGN_UP_FIELDS: readonly FormFieldConfig<SignUpField>[] = [
    { name: "name", label: "Name", type: "text", autoComplete: "name", required: true },
    emailField,
    {
        name: "password",
        label: "Password",
        type: "password",
        autoComplete: "new-password",
        required: true,
    },
    {
        name: "confirmPassword",
        label: "Confirm password",
        type: "password",
        autoComplete: "new-password",
        required: true,
    },
];
