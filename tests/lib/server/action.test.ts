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
    it("lê strings e ignora arquivos/ausências", () => {
        const formData = buildFormData({ email: "a@b.com" });
        formData.append("password", new Blob(["x"]));

        expect(readFormFields(formData, FIELDS)).toEqual({ email: "a@b.com", password: undefined });
    });
});

describe("pickSafeValues", () => {
    it("remove campos sensíveis e indefinidos", () => {
        expect(
            pickSafeValues({ email: "a@b.com", password: "x", confirmPassword: "x", token: "t", name: undefined })
        ).toEqual({ email: "a@b.com" });
    });
});

describe("toFieldErrors", () => {
    it("agrupa mensagens por campo conhecido", () => {
        const result = schema.safeParse({ email: "x", password: "1" });
        expect(result.success).toBe(false);
        expect(toFieldErrors(result.error!, FIELDS)).toEqual({
            email: ["Invalid email."],
            password: ["Too short."],
        });
    });

    it("ignora caminhos fora da lista", () => {
        const error = new z.ZodError([{ code: "custom", path: ["other"], message: "x", input: undefined }]);
        expect(toFieldErrors(error, FIELDS)).toEqual({});
    });
});

describe("parseFormData", () => {
    it("retorna os dados validados", () => {
        const result = parseFormData(schema, buildFormData({ email: "a@b.com", password: "123456" }), FIELDS);
        expect(result).toEqual({ success: true, data: { email: "a@b.com", password: "123456" } });
    });

    it("retorna estado de falha com erros por campo, sem devolver a senha", () => {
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
    it("registra o erro e devolve mensagem genérica", () => {
        const log = fakeLogger();
        const error = new Error("internal detail");

        const state = toActionFailure(error, { log, logMessage: "failed", context: { id: 1 }, values: { email: "a" } });

        expect(state).toEqual({ success: false, message: GENERIC_ERROR_MESSAGE, values: { email: "a" } });
        expect(log.error).toHaveBeenCalledWith({ id: 1, err: error }, "failed");
    });

    it("relança erros de controle do Next.js (redirect)", () => {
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
