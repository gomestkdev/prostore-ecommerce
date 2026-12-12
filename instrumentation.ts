import type { Instrumentation } from "next";

/**
 * Ponto de integração de observabilidade do Next.js.
 * Este arquivo também é compilado para o Edge Runtime; o código que depende
 * de Node.js fica em `lib/observability` e é importado apenas no runtime Node.js.
 */

export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { logServerStart, validateEnvironment } = await import("@/lib/observability/server-events");
        validateEnvironment();
        logServerStart();
    }
}

/** Registra, com stack trace, todo erro capturado pelo servidor (render, rotas, actions e proxy). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { logRequestError } = await import("@/lib/observability/server-events");
        logRequestError(error, request, context);
    }
};
