/**
 * Utilities shared by server and client code.
 * Do not import anything that depends on Node.js or Prisma here.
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
 * Returns `value` only when it is a relative path of this application
 * (e.g. `/product/abc`). Absolute URLs, `//host` and `/\host` are rejected
 * to prevent open redirects.
 */
export function getSafeCallbackUrl(value: unknown, fallback = DEFAULT_CALLBACK_URL): string {
    if (typeof value !== "string" || !value.startsWith("/")) {
        return fallback;
    }

    const secondChar = value.charAt(1);
    if (secondChar === "/" || secondChar === "\\") {
        return fallback;
    }

    // Browsers may strip control characters, turning "/\t/host" into "//host".
    if (hasControlCharacters(value)) {
        return fallback;
    }

    return value;
}
