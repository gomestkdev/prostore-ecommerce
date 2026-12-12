/**
 * Formatação de valores para exibição (servidor e cliente).
 */

const DEFAULT_LOCALE = "en-US";
const DEFAULT_CURRENCY = "USD";

/** Converte `number | string` em número finito; valores inválidos viram `0`. */
export function toNumber(value: number | string): number {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

/** Número com exatamente duas casas decimais (arredondado): `10` → `"10.00"`. */
export function formatNumberWithDecimal(value: number | string): string {
    return toNumber(value).toFixed(2);
}

/** Valor monetário localizado: `1234.5` → `"$1,234.50"`. */
export function formatCurrency(
    value: number | string,
    { locale = DEFAULT_LOCALE, currency = DEFAULT_CURRENCY } = {}
): string {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(toNumber(value));
}

/** Separa um preço em parte inteira e centavos: `19.9` → `{ integer: "19", cents: "90" }`. */
export function splitPrice(value: number | string): { integer: string; cents: string } {
    const [integer, cents] = formatNumberWithDecimal(value).split(".");
    return { integer, cents };
}

/** Data em formato curto localizado: `2026-12-12T00:00:00Z` → `"Dec 12, 2026"`. */
export function formatDate(value: Date | string, locale = DEFAULT_LOCALE): string {
    const date = typeof value === "string" ? new Date(value) : value;
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

/** Gera um slug URL-safe: `"Polo Shirt Classic!"` → `"polo-shirt-classic"`. */
export function slugify(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
