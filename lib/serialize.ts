/**
 * Serializes Prisma results into plain objects, safe to cross the
 * Server → Client Component boundary and to store in `"use cache"`.
 */

/** Structural shape of `Prisma.Decimal` (avoids depending on the generated client). */
type DecimalLike = { toFixed: (digits?: number) => string; toNumber: () => number };

/** Serialized type: `Date` → `string` (ISO) and `Decimal` → `string`. */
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

/** Recursively converts `Date` into ISO 8601 and `Decimal` into string. */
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
