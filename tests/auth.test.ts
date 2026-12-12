// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    verifyCredentials: vi.fn(),
    replaceDefaultUserName: vi.fn(),
}));

vi.mock("@/db/prisma", () => ({ default: {} }));
vi.mock("@/lib/services/user.service", () => ({
    verifyCredentials: mocks.verifyCredentials,
    replaceDefaultUserName: mocks.replaceDefaultUserName,
}));

import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { authorizeCredentials, config } from "@/auth";
import { DEFAULT_USER_ROLE, ROUTES } from "@/lib/constants";

type JwtParams = Parameters<typeof config.callbacks.jwt>[0];
type SessionParams = Parameters<typeof config.callbacks.session>[0];

const authUser = { id: "u1", name: "Jane", email: "jane@example.com", role: "admin" };

beforeEach(() => {
    mocks.verifyCredentials.mockReset();
    mocks.replaceDefaultUserName.mockReset().mockResolvedValue(null);
});

describe("Auth.js config", () => {
    it("trusts the proxy host and uses the custom sign-in page", () => {
        expect(config.trustHost).toBe(true);
        expect(config.pages).toEqual({ signIn: ROUTES.signIn, error: ROUTES.signIn });
        expect(config.session.strategy).toBe("jwt");
    });
});

describe("authorizeCredentials", () => {
    it("rejects invalid payloads without querying the user", async () => {
        await expect(authorizeCredentials({ email: "bad", password: "1" })).resolves.toBeNull();
        await expect(authorizeCredentials(undefined)).resolves.toBeNull();
        expect(mocks.verifyCredentials).not.toHaveBeenCalled();
    });

    it("delegates normalized credentials to the user service", async () => {
        mocks.verifyCredentials.mockResolvedValue(authUser);

        await expect(
            authorizeCredentials({ email: " Jane@Example.com ", password: "secret1" })
        ).resolves.toEqual(authUser);
        expect(mocks.verifyCredentials).toHaveBeenCalledWith({ email: "jane@example.com", password: "secret1" });
    });
});

describe("jwt callback", () => {
    it("stores the role and the replaced default name on sign-in", async () => {
        mocks.replaceDefaultUserName.mockResolvedValue("jane");

        const token = await config.callbacks.jwt({
            token: { name: "NO_NAME" },
            user: authUser,
        } as JwtParams);

        expect(token).toMatchObject({ role: "admin", name: "jane" });
        expect(mocks.replaceDefaultUserName).toHaveBeenCalledWith(authUser);
    });

    it("falls back to the default role and keeps the name when nothing is replaced", async () => {
        const token = await config.callbacks.jwt({
            token: { name: "Jane" },
            user: { ...authUser, role: undefined },
        } as JwtParams);

        expect(token).toMatchObject({ role: DEFAULT_USER_ROLE, name: "Jane" });
    });

    it("applies the name from a session update", async () => {
        const token = await config.callbacks.jwt({
            token: { name: "Jane", role: "user" },
            trigger: "update",
            session: { user: { name: "Jane Doe" } },
        } as JwtParams);

        expect(token).toMatchObject({ name: "Jane Doe", role: "user" });
        expect(mocks.replaceDefaultUserName).not.toHaveBeenCalled();
    });
});

describe("session callback", () => {
    it("copies id, name and role from the token", async () => {
        const session = { user: { email: "jane@example.com" }, expires: "2099-01-01" } as Session;
        const token: JWT = { sub: "u1", name: "Jane", role: "admin" };

        const result = await config.callbacks.session({ session, token } as SessionParams);

        expect(result.user).toMatchObject({ id: "u1", name: "Jane", role: "admin", email: "jane@example.com" });
    });

    it("uses the default role when the token has none", async () => {
        const session = { user: {}, expires: "2099-01-01" } as Session;

        const result = await config.callbacks.session({ session, token: {} } as SessionParams);

        expect(result.user.role).toBe(DEFAULT_USER_ROLE);
    });
});
