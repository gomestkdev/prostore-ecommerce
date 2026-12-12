/**
 * Utilitários compartilhados entre servidor e cliente.
 * Não importe aqui nada que dependa de Node.js ou do Prisma.
 */

export { cn } from "cn";

const DEFAULT_CALLBACK_URL = "/";

function hasControlCharacters(value: string): boolean {
    for (let index = 0; index < value.length; index++) {
        const code = value.charCodeAt(index);
        if (code <= 0x1f || code === 0x7f) {
            return true;
        }
    }
    return false;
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

    // Caracteres de controle podem ser descartados pelo navegador, transformando
    // "/\t/host" em "//host".
    if (hasControlCharacters(value)) {
        return fallback;
    }

    return value;
}
