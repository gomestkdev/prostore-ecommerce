import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [react()],
    resolve: {
        // Resolves the `@/` alias from tsconfig.json natively.
        tsconfigPaths: true,
        alias: {
            // `server-only` throws outside the React Server environment; tests use an empty module.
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
                // `next-auth` imports `next/server` without an extension (ESM); processed by Vite it resolves correctly.
                inline: ["next-auth", "@auth/core"],
            },
        },
        coverage: {
            provider: "v8",
            reportsDirectory: "./coverage",
            include: ["lib/**", "components/shared/**", "hooks/**", "auth.ts", "proxy.ts"],
            exclude: ["lib/generated/**"],
        },
    },
});
