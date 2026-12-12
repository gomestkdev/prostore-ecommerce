/**
 * Utilitários compartilhados entre servidor e cliente.
 * Não importe aqui nada que dependa de Node.js ou do Prisma.
 */

export { cn } from "cn";

const DEFAULT_CALLBACK_URL = "/";

/**
 * Converte um valor serializável em objeto literal (remove protótipos e
 * instâncias como `Decimal`). Observação: datas são convertidas em string ISO.
 */
export function convertToPlainObject<T>(value: T): T {
    return JSON.parse(JSON.stringify(value));
}

export function formatNumberWithDecimal(num: number): string {
    const [int, decimal = ""] = num.toString().split(".");
    return `${int}.${decimal.padEnd(2, "0")}`;
}

/**
 * Retorna `value` somente se for um caminho relativo da própria aplicação
 * (ex.: `/product/abc`). URLs absolutas, `//host` e `/\host` são rejeitadas
 * para impedir redirecionamentos abertos (open redirect).
 */
export function getSafeCallbackUrl(value: unknown, fallback = DEFAULT_CALLBACK_URL): string {
    if (typeof value !== "string" || !value.startsWith("/")) {
        return fallback;
    }

    const secondChar = value.charAt(1);
    if (secondChar === "/" || secondChar === "\\") {
        return fallback;
    }

    return value;
}
