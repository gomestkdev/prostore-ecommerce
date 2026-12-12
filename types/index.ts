/**
 * Tipos compartilhados entre servidor e cliente.
 */

/** Produto pronto para renderização: valores decimais como string e datas em ISO 8601. */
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

/** Erros de validação por campo (mensagens na ordem em que ocorreram). */
export type FieldErrors<TField extends string = string> = Partial<Record<TField, string[]>>;

/**
 * Estado retornado por server actions de formulário (consumido por `useActionState`).
 * `values` devolve os valores não sensíveis enviados, para repopular o
 * formulário após o reset automático do React 19.
 */
export type ActionState<TField extends string = string> = {
    success: boolean;
    message: string;
    fieldErrors?: FieldErrors<TField>;
    values?: Partial<Record<TField, string>>;
};

/** Assinatura de uma server action compatível com `useActionState`. */
export type FormAction<TField extends string = string> = (
    state: ActionState<TField>,
    formData: FormData
) => Promise<ActionState<TField>>;
