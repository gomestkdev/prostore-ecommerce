// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    signIn: vi.fn(),
    signOut: vi.fn(),
    registerUser: vi.fn(),
}));

// The actions only orchestrate: Auth.js and the user service are mocked.
vi.mock("@/auth", () => ({ signIn: mocks.signIn, signOut: mocks.signOut }));
vi.mock("@/lib/services/user.service", () => ({ registerUser: mocks.registerUser }));

import { redirect } from "next/navigation";
import { CredentialsSignin } from "next-auth";
import { signInWithCredentials, signOutUser, signUpUser } from "@/lib/actions/user.actions";
import { ConflictError, GENERIC_ERROR_MESSAGE } from "@/lib/errors";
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

    it("validates fields before calling Auth.js", async () => {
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

    it("normalizes the e-mail and only accepts an internal callbackUrl", async () => {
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

    it("forwards an internal callbackUrl", async () => {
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

    it("translates authentication failures into a generic message", async () => {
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

    it("does not expose details of unexpected errors", async () => {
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
        mocks.registerUser.mockReset();
    });

    it("returns field errors without echoing passwords", async () => {
        const state = await signUpUser(
            initialActionState,
            buildFormData({ ...valid, confirmPassword: "different" })
        );

        expect(state.fieldErrors).toEqual({ confirmPassword: ["Passwords don't match."] });
        expect(state.values).toEqual({ name: "Jane Doe", email: "Jane@Example.com" });
        expect(mocks.registerUser).not.toHaveBeenCalled();
    });

    it("registers the normalized user and signs in", async () => {
        mocks.registerUser.mockResolvedValue({ id: "u1" });
        mocks.signIn.mockRejectedValue(redirectError("/"));

        await expect(signUpUser(initialActionState, buildFormData(valid))).rejects.toBeDefined();

        expect(mocks.registerUser).toHaveBeenCalledWith({
            name: "Jane Doe",
            email: "jane@example.com",
            password: "secret1",
        });
        expect(mocks.signIn).toHaveBeenCalledWith("credentials", {
            email: "jane@example.com",
            password: "secret1",
            redirectTo: "/",
        });
    });

    it("reports an already registered e-mail on the email field", async () => {
        mocks.registerUser.mockRejectedValue(new ConflictError("email", "Email already exists."));

        const state = await signUpUser(initialActionState, buildFormData(valid));

        expect(state).toEqual({
            success: false,
            message: "Email already exists.",
            fieldErrors: { email: ["Email already exists."] },
            values: { name: "Jane Doe", email: "jane@example.com" },
        });
    });

    it("keeps the message but skips field errors for unknown conflict fields", async () => {
        mocks.registerUser.mockRejectedValue(new ConflictError("username", "Username already exists."));

        const state = await signUpUser(initialActionState, buildFormData(valid));

        expect(state.message).toBe("Username already exists.");
        expect(state.fieldErrors).toBeUndefined();
    });

    it("handles unexpected failures with a generic message", async () => {
        mocks.registerUser.mockRejectedValue(new Error("timeout"));

        const state = await signUpUser(initialActionState, buildFormData(valid));
        expect(state.message).toBe(GENERIC_ERROR_MESSAGE);
        expect(state.success).toBe(false);
    });
});

describe("signOutUser", () => {
    it("ends the session through Auth.js", async () => {
        mocks.signOut.mockResolvedValue(undefined);
        await signOutUser();
        expect(mocks.signOut).toHaveBeenCalledOnce();
    });
});
