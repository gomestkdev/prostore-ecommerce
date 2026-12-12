import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [tsconfigPaths(), react()],
    resolve: {
        alias: {
            // `server-only` lança erro fora do ambiente React Server; nos testes é um módulo vazio.
            "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
        },
    },
    test: {
        environment: "jsdom",
        globals: false,
        setupFiles: ["./tests/setup.ts"],
        include: ["**/*.test.{ts,tsx}"],
        exclude: ["node_modules/**", ".next/**", "lib/generated/**"],
        restoreMocks: true,
        server: {
            deps: {
                // `next-auth` importa `next/server` sem extensão (ESM); processado pelo Vite, resolve corretamente.
                inline: ["next-auth", "@auth/core"],
            },
        },
        coverage: {
            provider: "v8",
            reportsDirectory: "./coverage",
            include: ["lib/**", "components/shared/**", "hooks/**"],
            exclude: ["lib/generated/**"],
        },
    },
});
