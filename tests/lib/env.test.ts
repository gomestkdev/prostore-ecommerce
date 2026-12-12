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
    it("aplica padrões e converte tipos", () => {
        const env = parseServerEnv({ DATABASE_URL, LATEST_PRODUCTS_LIMIT: "8", LOG_TO_FILE: "false" });

        expect(env.NODE_ENV).toBe("development");
        expect(env.LATEST_PRODUCTS_LIMIT).toBe(8);
        expect(env.LOG_TO_FILE).toBe(false);
        expect(env.isProduction).toBe(false);
        expect(env.isVercel).toBe(false);
    });

    it("usa 4 produtos por padrão", () => {
        expect(parseServerEnv({ DATABASE_URL }).LATEST_PRODUCTS_LIMIT).toBe(4);
    });

    it("exige DATABASE_URL PostgreSQL", () => {
        expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
        expect(() => parseServerEnv({ DATABASE_URL: "mysql://x" })).toThrow(/PostgreSQL/);
    });

    it("rejeita limite inválido", () => {
        expect(() => parseServerEnv({ DATABASE_URL, LATEST_PRODUCTS_LIMIT: "-1" })).toThrow(
            /LATEST_PRODUCTS_LIMIT/
        );
    });

    it("aceita produção sem segredo (tratado como aviso, não como falha)", () => {
        expect(parseServerEnv({ DATABASE_URL, NODE_ENV: "production" }).isProduction).toBe(true);
    });

    it("não expõe valores na mensagem de erro", () => {
        expect(() => parseServerEnv({ DATABASE_URL: "mysql://secret-password@host" })).toThrow(
            expect.objectContaining({ message: expect.not.stringContaining("secret-password") })
        );
    });
});

describe("getEnvWarnings", () => {
    it("avisa sobre segredo ausente em produção", () => {
        const env = parseServerEnv({ DATABASE_URL, NODE_ENV: "production" });
        expect(getEnvWarnings(env)).toEqual([expect.stringMatching(/AUTH_SECRET/)]);
    });

    it("não avisa com AUTH_SECRET ou NEXTAUTH_SECRET", () => {
        expect(getEnvWarnings(parseServerEnv({ DATABASE_URL, NODE_ENV: "production", AUTH_SECRET: "s" }))).toEqual([]);
        expect(
            getEnvWarnings(parseServerEnv({ DATABASE_URL, NODE_ENV: "production", NEXTAUTH_SECRET: "l" }))
        ).toEqual([]);
    });

    it("não avisa durante o next build nem fora de produção", () => {
        expect(
            getEnvWarnings(
                parseServerEnv({ DATABASE_URL, NODE_ENV: "production", NEXT_PHASE: "phase-production-build" })
            )
        ).toEqual([]);
        expect(getEnvWarnings(parseServerEnv({ DATABASE_URL }))).toEqual([]);
    });
});

describe("parseLogEnv", () => {
    it("normaliza o nível e trata vazios como ausentes", () => {
        expect(parseLogEnv({ LOG_LEVEL: "WARN", LOG_DIR: "" })).toMatchObject({
            LOG_LEVEL: "warn",
            LOG_DIR: undefined,
        });
    });

    it("rejeita nível desconhecido e booleano inválido", () => {
        expect(() => parseLogEnv({ LOG_LEVEL: "verbose" })).toThrow(/LOG_LEVEL/);
        expect(() => parseLogEnv({ LOG_PRETTY: "yes" })).toThrow(/LOG_PRETTY/);
    });
});

describe("resolveServerUrl", () => {
    it("prioriza NEXT_PUBLIC_SERVER_URL e remove barra final", () => {
        expect(
            resolveServerUrl({ NEXT_PUBLIC_SERVER_URL: "https://shop.example/", VERCEL_URL: "x.vercel.app" })
        ).toBe("https://shop.example");
    });

    it("usa os domínios da Vercel com https", () => {
        expect(resolveServerUrl({ VERCEL_PROJECT_PRODUCTION_URL: "shop.vercel.app" })).toBe(
            "https://shop.vercel.app"
        );
        expect(resolveServerUrl({ VERCEL_URL: "preview-123.vercel.app" })).toBe(
            "https://preview-123.vercel.app"
        );
    });

    it("usa localhost apenas fora de produção", () => {
        expect(resolveServerUrl({ NODE_ENV: "development" })).toBe("http://localhost:3000");
        expect(() => resolveServerUrl({ NODE_ENV: "production" })).toThrow(/NEXT_PUBLIC_SERVER_URL/);
    });

    it("rejeita URL malformada", () => {
        expect(() => resolveServerUrl({ NEXT_PUBLIC_SERVER_URL: "http://" })).toThrow(/Invalid public server URL/);
    });
});

describe("parsePublicEnv", () => {
    it("aplica nome e descrição padrão", () => {
        expect(parsePublicEnv({})).toEqual({
            APP_NAME: DEFAULT_APP_NAME,
            APP_DESCRIPTION: DEFAULT_APP_DESCRIPTION,
        });
        expect(parsePublicEnv({ NEXT_PUBLIC_APP_NAME: " Shop " }).APP_NAME).toBe("Shop");
    });
});
