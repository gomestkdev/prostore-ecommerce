import type { HTMLInputAutoCompleteAttribute, HTMLInputTypeAttribute } from "react";

/**
 * Types shared by server and client code.
 */

/** Product ready for rendering: decimal values as strings and dates as ISO 8601. */
export type Product = {
    id: string;
    name: string;
    slug: string;
    category: string;
    brand: string;
    description: string;
    images: string[];
    stock: number;
    price: string;
    rating: string;
    numReviews: number;
    isFeatured: boolean;
    banner: string | null;
    createdAt: string;
    updatedAt: string;
};

/** Authenticated user data exposed to Auth.js (never includes the password hash). */
export type AuthUser = {
    id: string;
    name: string;
    email: string;
    role: string;
};

/** Per-field validation errors (messages in the order they occurred). */
export type FieldErrors<TField extends string = string> = Partial<Record<TField, string[]>>;

/**
 * State returned by form server actions (consumed by `useActionState`).
 * `values` echoes the non-sensitive submitted values so the form can be
 * repopulated after React 19 resets it.
 */
export type ActionState<TField extends string = string> = {
    success: boolean;
    message: string;
    fieldErrors?: FieldErrors<TField>;
    values?: Partial<Record<TField, string>>;
};

/** Signature of a server action compatible with `useActionState`. */
export type FormAction<TField extends string = string> = (
    state: ActionState<TField>,
    formData: FormData
) => Promise<ActionState<TField>>;

/**
 * Declarative form field configuration. Serializable, so it can be defined
 * in Server Components (or plain modules) and passed to Client Components.
 */
export type FormFieldConfig<TField extends string = string> = {
    name: TField;
    label: string;
    type?: HTMLInputTypeAttribute;
    autoComplete?: HTMLInputAutoCompleteAttribute;
    placeholder?: string;
    description?: string;
    required?: boolean;
    defaultValue?: string;
};
