// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import type { Logger } from "pino";
import { z } from "zod";
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors";
import {
    VALIDATION_ERROR_MESSAGE,
    parseFormData,
    pickSafeValues,
    readFormFields,
    toActionFailure,
    toFieldErrors,
} from "@/lib/server/action";
import { buildFormData } from "@/tests/factories";

const schema = z.object({
    email: z.email("Invalid email."),
    password: z.string().min(6, "Too short."),
});
const FIELDS = ["email", "password"] as const;

function fakeLogger() {
    return { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } as unknown as Logger & {
        error: ReturnType<typeof vi.fn>;
    };
}

describe("readFormFields", () => {
    it("reads strings and ignores files/missing entries", () => {
        const formData = buildFormData({ email: "a@b.com" });
        formData.append("password", new Blob(["x"]));

        expect(readFormFields(formData, FIELDS)).toEqual({ email: "a@b.com", password: undefined });
    });
});

describe("pickSafeValues", () => {
    it("drops sensitive and undefined fields", () => {
        expect(
            pickSafeValues({ email: "a@b.com", password: "x", confirmPassword: "x", token: "t", name: undefined })
        ).toEqual({ email: "a@b.com" });
    });
});

describe("toFieldErrors", () => {
    it("groups messages by known field", () => {
        const result = schema.safeParse({ email: "x", password: "1" });
        expect(result.success).toBe(false);
        expect(toFieldErrors(result.error!, FIELDS)).toEqual({
            email: ["Invalid email."],
            password: ["Too short."],
        });
    });

    it("ignores paths outside the list", () => {
        const error = new z.ZodError([{ code: "custom", path: ["other"], message: "x", input: undefined }]);
        expect(toFieldErrors(error, FIELDS)).toEqual({});
    });
});

describe("parseFormData", () => {
    it("returns the validated data", () => {
        const result = parseFormData(schema, buildFormData({ email: "a@b.com", password: "123456" }), FIELDS);
        expect(result).toEqual({ success: true, data: { email: "a@b.com", password: "123456" } });
    });

    it("returns a failure state with field errors, without echoing the password", () => {
        const result = parseFormData(schema, buildFormData({ email: "bad", password: "1" }), FIELDS);

        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.state).toEqual({
                success: false,
                message: VALIDATION_ERROR_MESSAGE,
                fieldErrors: { email: ["Invalid email."], password: ["Too short."] },
                values: { email: "bad" },
            });
        }
    });
});

describe("toActionFailure", () => {
    it("logs the error and returns a generic message", () => {
        const log = fakeLogger();
        const error = new Error("internal detail");

        const state = toActionFailure(error, { log, logMessage: "failed", context: { id: 1 }, values: { email: "a" } });

        expect(state).toEqual({ success: false, message: GENERIC_ERROR_MESSAGE, values: { email: "a" } });
        expect(log.error).toHaveBeenCalledWith({ id: 1, err: error }, "failed");
    });

    it("rethrows Next.js control-flow errors (redirect)", () => {
        const log = fakeLogger();
        let redirectError: unknown;
        try {
            redirect("/");
        } catch (error) {
            redirectError = error;
        }

        expect(() => toActionFailure(redirectError, { log, logMessage: "x" })).toThrow();
        expect(log.error).not.toHaveBeenCalled();
    });
});
