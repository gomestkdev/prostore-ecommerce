import type { HTMLInputAutoCompleteAttribute, HTMLInputTypeAttribute } from "react";

/**
 * Configuração declarativa de um campo de formulário. Serializável: pode ser
 * definida em Server Components e repassada a Client Components.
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
