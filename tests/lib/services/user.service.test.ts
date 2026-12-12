// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    createUser: vi.fn(),
    findUserCredentialsByEmail: vi.fn(),
    updateUserName: vi.fn(),
    hash: vi.fn(),
    compare: vi.fn(),
}));

vi.mock("@/lib/data/user.queries", () => ({
    createUser: mocks.createUser,
    findUserCredentialsByEmail: mocks.findUserCredentialsByEmail,
    updateUserName: mocks.updateUserName,
}));
vi.mock("bcrypt-ts-edge", () => ({ hash: mocks.hash, compare: mocks.compare }));

import { BCRYPT_SALT_ROUNDS, DEFAULT_USER_NAME } from "@/lib/constants";
import { ConflictError } from "@/lib/errors";
import { Prisma } from "@/lib/generated/prisma/client";
import {
    deriveNameFromEmail,
    registerUser,
    replaceDefaultUserName,
    verifyCredentials,
} from "@/lib/services/user.service";

const storedUser = {
    id: "u1",
    name: "Jane",
    email: "jane@example.com",
    role: "user",
    password: "stored-hash",
};

beforeEach(() => {
    for (const mock of Object.values(mocks)) {
        mock.mockReset();
    }
});

describe("registerUser", () => {
    const input = { name: "Jane", email: "jane@example.com", password: "secret1" };

    it("hashes the password before persisting the user", async () => {
        mocks.hash.mockResolvedValue("hashed");
        mocks.createUser.mockResolvedValue({ id: "u1" });

        await expect(registerUser(input)).resolves.toEqual({ id: "u1" });

        expect(mocks.hash).toHaveBeenCalledWith("secret1", BCRYPT_SALT_ROUNDS);
        expect(mocks.createUser).toHaveBeenCalledWith({
            name: "Jane",
            email: "jane@example.com",
            passwordHash: "hashed",
        });
    });

    it("turns a unique constraint violation into a ConflictError", async () => {
        mocks.hash.mockResolvedValue("hashed");
        mocks.createUser.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError("unique", {
                code: "P2002",
                clientVersion: "7.0.0",
                meta: { driverAdapterError: { cause: { constraint: { fields: ["email"] } } } },
            })
        );

        const error = await registerUser(input).catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(ConflictError);
        expect(error).toMatchObject({ field: "email", message: "Email already exists." });
    });

    it("rethrows unexpected errors unchanged", async () => {
        const failure = new Error("connection lost");
        mocks.hash.mockResolvedValue("hashed");
        mocks.createUser.mockRejectedValue(failure);

        await expect(registerUser(input)).rejects.toBe(failure);
    });
});

describe("verifyCredentials", () => {
    const credentials = { email: "jane@example.com", password: "secret1" };

    it("returns the user without the password hash when the password matches", async () => {
        mocks.findUserCredentialsByEmail.mockResolvedValue(storedUser);
        mocks.compare.mockResolvedValue(true);

        await expect(verifyCredentials(credentials)).resolves.toEqual({
            id: "u1",
            name: "Jane",
            email: "jane@example.com",
            role: "user",
        });
        expect(mocks.compare).toHaveBeenCalledWith("secret1", "stored-hash");
    });

    it("returns null for unknown users and accounts without a password", async () => {
        mocks.findUserCredentialsByEmail.mockResolvedValueOnce(null);
        await expect(verifyCredentials(credentials)).resolves.toBeNull();

        mocks.findUserCredentialsByEmail.mockResolvedValueOnce({ ...storedUser, password: null });
        await expect(verifyCredentials(credentials)).resolves.toBeNull();

        expect(mocks.compare).not.toHaveBeenCalled();
    });

    it("returns null when the password does not match", async () => {
        mocks.findUserCredentialsByEmail.mockResolvedValue(storedUser);
        mocks.compare.mockResolvedValue(false);

        await expect(verifyCredentials(credentials)).resolves.toBeNull();
    });
});

describe("replaceDefaultUserName", () => {
    it("derives the name from the e-mail prefix", () => {
        expect(deriveNameFromEmail("jane.doe@example.com")).toBe("jane.doe");
    });

    it("replaces and persists the schema default name", async () => {
        mocks.updateUserName.mockResolvedValue(undefined);

        await expect(
            replaceDefaultUserName({ id: "u1", name: DEFAULT_USER_NAME, email: "jane.doe@example.com" })
        ).resolves.toBe("jane.doe");
        expect(mocks.updateUserName).toHaveBeenCalledWith("u1", "jane.doe");
    });

    it.each([
        { id: "u1", name: "Jane", email: "jane@example.com" },
        { id: undefined, name: DEFAULT_USER_NAME, email: "jane@example.com" },
        { id: "u1", name: DEFAULT_USER_NAME, email: null },
    ])("leaves %j untouched", async (user) => {
        await expect(replaceDefaultUserName(user)).resolves.toBeNull();
        expect(mocks.updateUserName).not.toHaveBeenCalled();
    });
});
