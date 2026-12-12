import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Minimum variables required by the environment validation (`lib/env`).
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.LOG_LEVEL ??= "fatal";
process.env.LOG_TO_FILE ??= "false";

afterEach(() => {
    cleanup();
});
