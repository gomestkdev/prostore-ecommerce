// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
    DEFAULT_APP_DESCRIPTION,
    DEFAULT_APP_NAME,
    getEnvWarnings,
    parseLogEnv,
    parsePublicEnv,
    parseServerEnv,
    resolveServerUrl,
} from "@/lib/env/schema";

const DATABASE_URL = "postgresql://user:pass@host/db?sslmode=require";

describe("parseServerEnv", () => {
    it("applies defaults and coerces types", () => {
        const env = parseServerEnv({ DATABASE_URL, LATEST_PRODUCTS_LIMIT: "8", LOG_TO_FILE: "false" });

        expect(env.NODE_ENV).toBe("development");
        expect(env.LATEST_PRODUCTS_LIMIT).toBe(8);
        expect(env.LOG_TO_FILE).toBe(false);
        expect(env.isProduction).toBe(false);
        expect(env.isVercel).toBe(false);
    });

    it("uses 4 products by default", () => {
        expect(parseServerEnv({ DATABASE_URL }).LATEST_PRODUCTS_LIMIT).toBe(4);
    });

    it("requires a PostgreSQL DATABASE_URL", () => {
        expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
        expect(() => parseServerEnv({ DATABASE_URL: "mysql://x" })).toThrow(/PostgreSQL/);
    });

    it("rejects an invalid limit", () => {
        expect(() => parseServerEnv({ DATABASE_URL, LATEST_PRODUCTS_LIMIT: "-1" })).toThrow(
            /LATEST_PRODUCTS_LIMIT/
        );
    });

    it("accepts production without a secret (warning, not failure)", () => {
        expect(parseServerEnv({ DATABASE_URL, NODE_ENV: "production" }).isProduction).toBe(true);
    });

    it("accepts an absolute AUTH_URL and treats an empty one as missing", () => {
        expect(parseServerEnv({ DATABASE_URL, AUTH_URL: "https://shop.example" }).AUTH_URL).toBe(
            "https://shop.example"
        );
        expect(parseServerEnv({ DATABASE_URL, AUTH_URL: "" }).AUTH_URL).toBeUndefined();
    });

    it("rejects a malformed AUTH_URL", () => {
        expect(() => parseServerEnv({ DATABASE_URL, AUTH_URL: "shop.example" })).toThrow(/AUTH_URL/);
        expect(() => parseServerEnv({ DATABASE_URL, AUTH_URL: "ftp://shop.example" })).toThrow(/AUTH_URL/);
    });

    it("does not expose values in the error message", () => {
        expect(() => parseServerEnv({ DATABASE_URL: "mysql://secret-password@host" })).toThrow(
            expect.objectContaining({ message: expect.not.stringContaining("secret-password") })
        );
    });
});

describe("getEnvWarnings", () => {
    it("warns about a missing secret in production", () => {
        const env = parseServerEnv({ DATABASE_URL, NODE_ENV: "production" });
        expect(getEnvWarnings(env)).toEqual([expect.stringMatching(/AUTH_SECRET/)]);
    });

    it("does not warn with AUTH_SECRET or NEXTAUTH_SECRET", () => {
        expect(getEnvWarnings(parseServerEnv({ DATABASE_URL, NODE_ENV: "production", AUTH_SECRET: "s" }))).toEqual([]);
        expect(
            getEnvWarnings(parseServerEnv({ DATABASE_URL, NODE_ENV: "production", NEXTAUTH_SECRET: "l" }))
        ).toEqual([]);
    });

    it("does not warn during next build or outside production", () => {
        expect(
            getEnvWarnings(
                parseServerEnv({ DATABASE_URL, NODE_ENV: "production", NEXT_PHASE: "phase-production-build" })
            )
        ).toEqual([]);
        expect(getEnvWarnings(parseServerEnv({ DATABASE_URL }))).toEqual([]);
    });
});

describe("parseLogEnv", () => {
    it("normalizes the level and treats empty values as missing", () => {
        expect(parseLogEnv({ LOG_LEVEL: "WARN", LOG_DIR: "" })).toMatchObject({
            LOG_LEVEL: "warn",
            LOG_DIR: undefined,
        });
    });

    it("rejects an unknown level and an invalid boolean", () => {
        expect(() => parseLogEnv({ LOG_LEVEL: "verbose" })).toThrow(/LOG_LEVEL/);
        expect(() => parseLogEnv({ LOG_PRETTY: "yes" })).toThrow(/LOG_PRETTY/);
    });
});

describe("resolveServerUrl", () => {
    it("prefers NEXT_PUBLIC_SERVER_URL and strips the trailing slash", () => {
        expect(
            resolveServerUrl({ NEXT_PUBLIC_SERVER_URL: "https://shop.example/", VERCEL_URL: "x.vercel.app" })
        ).toBe("https://shop.example");
    });

    it("uses Vercel domains with https", () => {
        expect(resolveServerUrl({ VERCEL_PROJECT_PRODUCTION_URL: "shop.vercel.app" })).toBe(
            "https://shop.vercel.app"
        );
        expect(resolveServerUrl({ VERCEL_URL: "preview-123.vercel.app" })).toBe(
            "https://preview-123.vercel.app"
        );
    });

    it("uses localhost only outside production", () => {
        expect(resolveServerUrl({ NODE_ENV: "development" })).toBe("http://localhost:3000");
        expect(() => resolveServerUrl({ NODE_ENV: "production" })).toThrow(/NEXT_PUBLIC_SERVER_URL/);
    });

    it("rejects a malformed URL", () => {
        expect(() => resolveServerUrl({ NEXT_PUBLIC_SERVER_URL: "http://" })).toThrow(/Invalid public server URL/);
    });
});

describe("parsePublicEnv", () => {
    it("applies default name and description", () => {
        expect(parsePublicEnv({})).toEqual({
            APP_NAME: DEFAULT_APP_NAME,
            APP_DESCRIPTION: DEFAULT_APP_DESCRIPTION,
        });
        expect(parsePublicEnv({ NEXT_PUBLIC_APP_NAME: " Shop " }).APP_NAME).toBe("Shop");
    });
});
