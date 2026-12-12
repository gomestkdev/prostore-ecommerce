// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import {
    ConflictError,
    GENERIC_ERROR_MESSAGE,
    formatError,
    getUniqueConstraintField,
    isUniqueConstraintError,
} from "@/lib/errors";

function knownError(code: string, meta?: Record<string, unknown>) {
    return new Prisma.PrismaClientKnownRequestError("db error", { code, clientVersion: "7.0.0", meta });
}

describe("isUniqueConstraintError", () => {
    it("detects P2002", () => {
        expect(isUniqueConstraintError(knownError("P2002"))).toBe(true);
        expect(isUniqueConstraintError(knownError("P2025"))).toBe(false);
        expect(isUniqueConstraintError(new Error("x"))).toBe(false);
    });
});

describe("getUniqueConstraintField", () => {
    it("returns undefined for unknown meta shapes", () => {
        expect(getUniqueConstraintField(undefined)).toBeUndefined();
        expect(getUniqueConstraintField({ target: [1] })).toBeUndefined();
        expect(getUniqueConstraintField({ driverAdapterError: { cause: null } })).toBeUndefined();
    });
});

describe("ConflictError", () => {
    it("carries the field and a user-safe message", () => {
        const error = new ConflictError("email", "Email already exists.");

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("ConflictError");
        expect(error.field).toBe("email");
        expect(formatError(error)).toBe("Email already exists.");
    });
});

describe("formatError", () => {
    it("joins the messages of a ZodError", () => {
        const result = z.object({ a: z.string().min(2, "A too short."), b: z.email("Bad email.") }).safeParse({
            a: "x",
            b: "y",
        });
        expect(result.success).toBe(false);
        expect(formatError(result.error)).toBe("A too short. Bad email.");
    });

    it("uses meta.target from the classic client", () => {
        expect(formatError(knownError("P2002", { target: ["email"] }))).toBe("Email already exists.");
        expect(formatError(knownError("P2002", { target: "slug" }))).toBe("Slug already exists.");
    });

    it("uses meta.driverAdapterError from Prisma 7", () => {
        const error = knownError("P2002", {
            driverAdapterError: { cause: { constraint: { fields: ["email"] } } },
        });
        expect(formatError(error)).toBe("Email already exists.");
    });

    it("uses 'Field' when the field is unknown", () => {
        expect(formatError(knownError("P2002"))).toBe("Field already exists.");
    });

    it("never exposes details of unexpected errors", () => {
        expect(formatError(new Error("connection refused at 10.0.0.1"))).toBe(GENERIC_ERROR_MESSAGE);
        expect(formatError("boom")).toBe(GENERIC_ERROR_MESSAGE);
    });
});
