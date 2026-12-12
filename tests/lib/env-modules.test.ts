// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_APP_DESCRIPTION, DEFAULT_APP_NAME } from "@/lib/env/schema";

/**
 * `lib/env/public.ts` and `lib/env/server.ts` validate `process.env` when the
 * module loads, so each case stubs the environment and re-imports them.
 */

beforeEach(() => {
    vi.resetModules();
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("lib/env/public", () => {
    it("reads the public variables", async () => {
        vi.stubEnv("NEXT_PUBLIC_APP_NAME", "Shop");
        vi.stubEnv("NEXT_PUBLIC_APP_DESCRIPTION", "Best shop");

        const { publicEnv } = await import("@/lib/env/public");

        expect(publicEnv).toEqual({ APP_NAME: "Shop", APP_DESCRIPTION: "Best shop" });
    });

    it("falls back to the defaults when the variables are blank", async () => {
        vi.stubEnv("NEXT_PUBLIC_APP_NAME", " ");
        vi.stubEnv("NEXT_PUBLIC_APP_DESCRIPTION", "");

        const { publicEnv } = await import("@/lib/env/public");

        expect(publicEnv).toEqual({ APP_NAME: DEFAULT_APP_NAME, APP_DESCRIPTION: DEFAULT_APP_DESCRIPTION });
    });
});

describe("lib/env/server", () => {
    it("validates the server variables and resolves the public URL", async () => {
        vi.stubEnv("DATABASE_URL", "postgresql://user:pass@db.example.com/app");
        vi.stubEnv("LATEST_PRODUCTS_LIMIT", "8");
        vi.stubEnv("NEXT_PUBLIC_SERVER_URL", "https://shop.example.com/");

        const { env, SERVER_URL } = await import("@/lib/env/server");

        expect(env.LATEST_PRODUCTS_LIMIT).toBe(8);
        expect(env.isProduction).toBe(false);
        expect(SERVER_URL).toBe("https://shop.example.com");
    });

    it("aborts with a descriptive error when DATABASE_URL is invalid", async () => {
        vi.stubEnv("DATABASE_URL", "mysql://user:pass@db.example.com/app");

        await expect(import("@/lib/env/server")).rejects.toThrow(/DATABASE_URL must be a PostgreSQL connection string/);
    });
});
