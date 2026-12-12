// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const log = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), fatal: vi.fn() }));

vi.mock("@/lib/logger", () => ({
    LOG_FILE_PATH: null,
    getLogger: () => log,
    logger: { level: "info" },
}));

import type { Instrumentation } from "next";
import { logRequestError, logServerStart, validateEnvironment } from "@/lib/observability/server-events";

type RequestErrorArgs = Parameters<Instrumentation.onRequestError>;

beforeEach(() => {
    for (const fn of Object.values(log)) {
        fn.mockReset();
    }
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("validateEnvironment", () => {
    it("logs a fatal error and rethrows when a required variable is invalid", () => {
        vi.stubEnv("DATABASE_URL", "mysql://wrong");

        expect(() => validateEnvironment()).toThrow(/DATABASE_URL/);
        expect(log.fatal).toHaveBeenCalledOnce();
    });

    it("logs degraded settings as warnings without aborting", () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("AUTH_SECRET", "");
        vi.stubEnv("NEXTAUTH_SECRET", "");

        expect(() => validateEnvironment()).not.toThrow();
        expect(log.warn).toHaveBeenCalledWith(expect.stringContaining("AUTH_SECRET"));
    });
});

describe("logServerStart", () => {
    it("logs runtime details", () => {
        logServerStart();

        expect(log.info).toHaveBeenCalledWith(
            expect.objectContaining({ nodeVersion: process.version, logLevel: "info", logFile: null }),
            "Server instance started"
        );
    });
});

describe("logRequestError", () => {
    it("logs route context and request id but never the raw headers", () => {
        const error = Object.assign(new Error("boom"), { digest: "123" });
        const request = {
            path: "/product/abc",
            method: "GET",
            headers: { "x-request-id": "req-1", cookie: "session=secret" },
        } as RequestErrorArgs[1];
        const context = {
            routerKind: "App Router",
            routePath: "/product/[slug]",
            routeType: "render",
            renderSource: "react-server-components",
            revalidateReason: undefined,
        } as RequestErrorArgs[2];

        logRequestError(error, request, context);

        const [payload] = log.error.mock.calls[0];
        expect(payload).toMatchObject({
            err: error,
            digest: "123",
            request: { method: "GET", path: "/product/abc", requestId: "req-1" },
            context: { routePath: "/product/[slug]", routeType: "render" },
        });
        expect(JSON.stringify(payload.request)).not.toContain("session=secret");
    });
});
