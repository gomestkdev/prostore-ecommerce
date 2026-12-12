import type { Instrumentation } from "next";

/**
 * Next.js observability hook.
 * This file is also compiled for the Edge Runtime; Node.js-dependent code
 * lives in `lib/observability` and is imported in the Node.js runtime only.
 */

/** Validates the environment and logs startup once per server instance. */
export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { logServerStart, validateEnvironment } = await import("@/lib/observability/server-events");
        validateEnvironment();
        logServerStart();
    }
}

/** Logs, with stack trace, every error caught by the server (render, routes, actions and proxy). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const { logRequestError } = await import("@/lib/observability/server-events");
        logRequestError(error, request, context);
    }
};
