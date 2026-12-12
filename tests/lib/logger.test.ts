// @vitest-environment node
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Logger } from "pino";
import { parseLogEnv } from "@/lib/env/schema";
import { DEFAULT_LOG_DIR, LOG_FILE_PATH, getLogger, logger, maskEmail, measure, resolveLogTargets } from "@/lib/logger";

describe("maskEmail", () => {
    it.each([
        ["joao.silva@exemplo.com", "jo***@exemplo.com"],
        ["a@b.com", "a***@b.com"],
        ["invalid", "***"],
        [null, "[unknown]"],
        [undefined, "[unknown]"],
        ["", "[unknown]"],
    ])("%j → %s", (input, expected) => {
        expect(maskEmail(input)).toBe(expected);
    });
});

describe("logger", () => {
    it("uses the level configured for tests", () => {
        expect(logger.level).toBe("fatal");
    });

    it("does not write to a file during tests", () => {
        expect(LOG_FILE_PATH).toBeNull();
    });

    it("creates a child logger with the module field", () => {
        expect(getLogger("orders").bindings()).toMatchObject({ module: "orders" });
    });
});

describe("measure", () => {
    function fakeLogger() {
        return { debug: vi.fn(), warn: vi.fn(), error: vi.fn() };
    }

    it("returns the result and logs the duration", async () => {
        const log = fakeLogger();
        await expect(measure(log as unknown as Logger, "op", async () => 42, { id: 1 })).resolves.toBe(42);

        expect(log.debug).toHaveBeenCalledWith(
            expect.objectContaining({ id: 1, operation: "op", durationMs: expect.any(Number) }),
            "op completed"
        );
    });

    it("logs and rethrows failures", async () => {
        const log = fakeLogger();
        const error = new Error("boom");

        await expect(
            measure(log as unknown as Logger, "op", async () => {
                throw error;
            })
        ).rejects.toBe(error);
        expect(log.error).toHaveBeenCalledWith(expect.objectContaining({ err: error }), "op failed");
    });

    it("logs expected failures as warnings without the error", async () => {
        const log = fakeLogger();
        const error = new Error("duplicate");

        await expect(
            measure(
                log as unknown as Logger,
                "op",
                async () => {
                    throw error;
                },
                {},
                { isExpectedError: (reason) => reason === error }
            )
        ).rejects.toBe(error);
        expect(log.warn).toHaveBeenCalledWith(expect.not.objectContaining({ err: error }), "op rejected");
        expect(log.error).not.toHaveBeenCalled();
    });
});

describe("resolveLogTargets", () => {
    const resolve = (env: Record<string, string>) => resolveLogTargets(parseLogEnv(env), "/app");

    it("writes artefatos/logs/app.log and pretty output in local development", () => {
        expect(resolve({ NODE_ENV: "development" })).toEqual({
            level: "debug",
            pretty: true,
            filePath: "/app/artefatos/logs/app.log",
        });
    });

    it("uses JSON on stdout only in production, even when LOG_TO_FILE=true", () => {
        expect(resolve({ NODE_ENV: "production", LOG_TO_FILE: "true" })).toEqual({
            level: "info",
            pretty: false,
            filePath: null,
        });
    });

    it("never writes a file on Vercel", () => {
        expect(resolve({ NODE_ENV: "development", VERCEL: "1" }).filePath).toBeNull();
    });

    it("keeps files off in tests unless enabled, and honors LOG_TO_FILE=false locally", () => {
        expect(resolve({ NODE_ENV: "test" }).filePath).toBeNull();
        expect(resolve({ NODE_ENV: "test", LOG_TO_FILE: "true" }).filePath).toBe("/app/artefatos/logs/app.log");
        expect(resolve({ NODE_ENV: "development", LOG_TO_FILE: "false" }).filePath).toBeNull();
    });

    it("defaults the log directory to artefatos/logs", () => {
        expect(DEFAULT_LOG_DIR).toBe(path.join("artefatos", "logs"));
    });

    it("honors LOG_DIR, LOG_LEVEL and LOG_PRETTY", () => {
        expect(
            resolve({ NODE_ENV: "production", LOG_LEVEL: "warn", LOG_PRETTY: "true", LOG_DIR: "/var/log/app" })
        ).toEqual({ level: "warn", pretty: true, filePath: null });
        expect(resolve({ NODE_ENV: "development", LOG_DIR: "/tmp/logs" }).filePath).toBe("/tmp/logs/app.log");
    });
});
