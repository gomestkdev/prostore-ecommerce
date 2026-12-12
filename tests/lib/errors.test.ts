// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import { GENERIC_ERROR_MESSAGE, formatError, isUniqueConstraintError } from "@/lib/errors";

function knownError(code: string, meta?: Record<string, unknown>) {
    return new Prisma.PrismaClientKnownRequestError("db error", { code, clientVersion: "7.0.0", meta });
}

describe("isUniqueConstraintError", () => {
    it("identifica P2002", () => {
        expect(isUniqueConstraintError(knownError("P2002"))).toBe(true);
        expect(isUniqueConstraintError(knownError("P2025"))).toBe(false);
        expect(isUniqueConstraintError(new Error("x"))).toBe(false);
    });
});

describe("formatError", () => {
    it("junta as mensagens de um ZodError", () => {
        const result = z.object({ a: z.string().min(2, "A too short."), b: z.email("Bad email.") }).safeParse({
            a: "x",
            b: "y",
        });
        expect(result.success).toBe(false);
        expect(formatError(result.error)).toBe("A too short. Bad email.");
    });

    it("usa meta.target do client clássico", () => {
        expect(formatError(knownError("P2002", { target: ["email"] }))).toBe("Email already exists.");
        expect(formatError(knownError("P2002", { target: "slug" }))).toBe("Slug already exists.");
    });

    it("usa meta.driverAdapterError do Prisma 7", () => {
        const error = knownError("P2002", {
            driverAdapterError: { cause: { constraint: { fields: ["email"] } } },
        });
        expect(formatError(error)).toBe("Email already exists.");
    });

    it("usa 'Field' quando o campo é desconhecido", () => {
        expect(formatError(knownError("P2002"))).toBe("Field already exists.");
    });

    it("nunca expõe detalhes de erros inesperados", () => {
        expect(formatError(new Error("connection refused at 10.0.0.1"))).toBe(GENERIC_ERROR_MESSAGE);
        expect(formatError("boom")).toBe(GENERIC_ERROR_MESSAGE);
    });
});
