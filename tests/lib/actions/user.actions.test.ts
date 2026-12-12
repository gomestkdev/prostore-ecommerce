// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    signIn: vi.fn(),
    signOut: vi.fn(),
    create: vi.fn(),
    hash: vi.fn(),
}));

vi.mock("@/auth", () => ({ signIn: mocks.signIn, signOut: mocks.signOut }));
vi.mock("@/db/prisma", () => ({ default: { user: { create: mocks.create } } }));
vi.mock("bcrypt-ts-edge", () => ({ hash: mocks.hash }));

import { redirect } from "next/navigation";
import { CredentialsSignin } from "next-auth";
import { Prisma } from "@/lib/generated/prisma/client";
import { signInWithCredentials, signOutUser, signUpUser } from "@/lib/actions/user.actions";
import { BCRYPT_SALT_ROUNDS } from "@/lib/constants";
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors";
import { VALIDATION_ERROR_MESSAGE } from "@/lib/server/action";
import { initialActionState } from "@/lib/action-state";
import { buildFormData } from "@/tests/factories";

function redirectError(path: string): unknown {
    try {
        redirect(path);
    } catch (error) {
        return error;
    }
}

describe("signInWithCredentials", () => {
    beforeEach(() => {
        mocks.signIn.mockReset();
    });

    it("valida os campos antes de chamar o Auth.js", async () => {
        const state = await signInWithCredentials(
            initialActionState,
            buildFormData({ email: "bad", password: "1" })
        );

        expect(state).toMatchObject({
            success: false,
            message: VALIDATION_ERROR_MESSAGE,
            fieldErrors: {
                email: ["Invalid email address."],
                password: ["Password must be at least 6 characters."],
            },
            values: { email: "bad" },
        });
        expect(mocks.signIn).not.toHaveBeenCalled();
    });

    it("normaliza o e-mail e só aceita callbackUrl interno", async () => {
        mocks.signIn.mockRejectedValue(redirectError("/"));

        await expect(
            signInWithCredentials(
                initialActionState,
                buildFormData({
                    email: " USER@Example.com ",
                    password: "123456",
                    callbackUrl: "https://evil.example",
                })
            )
        ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

        expect(mocks.signIn).toHaveBeenCalledWith("credentials", {
            email: "user@example.com",
            password: "123456",
            redirectTo: "/",
        });
    });

    it("repassa callbackUrl interno", async () => {
        mocks.signIn.mockRejectedValue(redirectError("/product/abc"));

        await expect(
            signInWithCredentials(
                initialActionState,
                buildFormData({ email: "user@example.com", password: "123456", callbackUrl: "/product/abc" })
            )
        ).rejects.toBeDefined();
        expect(mocks.signIn).toHaveBeenCalledWith(
            "credentials",
            expect.objectContaining({ redirectTo: "/product/abc" })
        );
    });

    it("traduz falha de autenticação em mensagem genérica", async () => {
        mocks.signIn.mockRejectedValue(new CredentialsSignin());

        const state = await signInWithCredentials(
            initialActionState,
            buildFormData({ email: "user@example.com", password: "wrong-pass" })
        );

        expect(state).toEqual({
            success: false,
            message: "Invalid email or password.",
            values: { email: "user@example.com" },
        });
    });

    it("não expõe detalhes de erros inesperados", async () => {
        mocks.signIn.mockRejectedValue(new Error("db connection string leaked"));

        const state = await signInWithCredentials(
            initialActionState,
            buildFormData({ email: "user@example.com", password: "123456" })
        );

        expect(state.message).toBe(GENERIC_ERROR_MESSAGE);
    });
});

describe("signUpUser", () => {
    const valid = {
        name: "Jane Doe",
        email: "Jane@Example.com",
        password: "secret1",
        confirmPassword: "secret1",
    };

    beforeEach(() => {
        mocks.signIn.mockReset();
        mocks.create.mockReset();
        mocks.hash.mockReset().mockResolvedValue("hashed");
    });

    it("retorna erros por campo sem devolver senhas", async () => {
        const state = await signUpUser(
            initialActionState,
            buildFormData({ ...valid, confirmPassword: "different" })
        );

        expect(state.fieldErrors).toEqual({ confirmPassword: ["Passwords don't match."] });
        expect(state.values).toEqual({ name: "Jane Doe", email: "Jane@Example.com" });
        expect(mocks.create).not.toHaveBeenCalled();
    });

    it("cria o usuário com senha hasheada e autentica", async () => {
        mocks.create.mockResolvedValue({ id: "u1" });
        mocks.signIn.mockRejectedValue(redirectError("/"));

        await expect(signUpUser(initialActionState, buildFormData(valid))).rejects.toBeDefined();

        expect(mocks.hash).toHaveBeenCalledWith("secret1", BCRYPT_SALT_ROUNDS);
        expect(mocks.create).toHaveBeenCalledWith({
            data: { name: "Jane Doe", email: "jane@example.com", password: "hashed" },
            select: { id: true },
        });
        expect(mocks.signIn).toHaveBeenCalledWith("credentials", {
            email: "jane@example.com",
            password: "secret1",
            redirectTo: "/",
        });
    });

    it("indica e-mail já cadastrado no campo email", async () => {
        mocks.create.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError("unique", {
                code: "P2002",
                clientVersion: "7.0.0",
                meta: { target: ["email"] },
            })
        );

        const state = await signUpUser(initialActionState, buildFormData(valid));

        expect(state).toEqual({
            success: false,
            message: "Email already exists.",
            fieldErrors: { email: ["Email already exists."] },
            values: { name: "Jane Doe", email: "jane@example.com" },
        });
    });

    it("trata falhas inesperadas com mensagem genérica", async () => {
        mocks.create.mockRejectedValue(new Error("timeout"));

        const state = await signUpUser(initialActionState, buildFormData(valid));
        expect(state.message).toBe(GENERIC_ERROR_MESSAGE);
        expect(state.success).toBe(false);
    });
});

describe("signOutUser", () => {
    it("encerra a sessão via Auth.js", async () => {
        mocks.signOut.mockResolvedValue(undefined);
        await signOutUser();
        expect(mocks.signOut).toHaveBeenCalledOnce();
    });
});
