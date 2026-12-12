/**
 * Serialização de resultados do Prisma em objetos planos, seguros para
 * cruzar a fronteira Server → Client Component e para o cache (`"use cache"`).
 */

/** Interface estrutural de `Prisma.Decimal` (evita depender do client gerado). */
type DecimalLike = { toFixed: (digits?: number) => string; toNumber: () => number };

/** Tipo resultante da serialização: `Date` → `string` (ISO) e `Decimal` → `string`. */
export type Serialized<T> = T extends Date
    ? string
    : T extends DecimalLike
      ? string
      : T extends readonly (infer U)[]
        ? Serialized<U>[]
        : T extends object
          ? { [K in keyof T]: Serialized<T[K]> }
          : T;

function isDecimalLike(value: object): value is DecimalLike {
    return (
        "toFixed" in value &&
        "toNumber" in value &&
        typeof (value as DecimalLike).toFixed === "function" &&
        typeof (value as DecimalLike).toNumber === "function"
    );
}

/** Converte recursivamente `Date` em ISO 8601 e `Decimal` em string. */
export function serialize<T>(value: T): Serialized<T> {
    if (value === null || typeof value !== "object") {
        return value as Serialized<T>;
    }

    if (value instanceof Date) {
        return value.toISOString() as Serialized<T>;
    }

    if (isDecimalLike(value)) {
        return value.toString() as Serialized<T>;
    }

    if (Array.isArray(value)) {
        return value.map((item) => serialize(item)) as Serialized<T>;
    }

    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
        result[key] = serialize(entry);
    }
    return result as Serialized<T>;
}
