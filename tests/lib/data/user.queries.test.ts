// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, create, update } = vi.hoisted(() => ({
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
}));

vi.mock("@/db/prisma", () => ({ default: { user: { findUnique, create, update } } }));

import { createUser, findUserCredentialsByEmail, updateUserName } from "@/lib/data/user.queries";

describe("user.queries", () => {
    beforeEach(() => {
        findUnique.mockReset();
        create.mockReset();
        update.mockReset();
    });

    it("findUserCredentialsByEmail selects only the authentication columns", async () => {
        findUnique.mockResolvedValue(null);

        await expect(findUserCredentialsByEmail("jane@example.com")).resolves.toBeNull();
        expect(findUnique).toHaveBeenCalledWith({
            where: { email: "jane@example.com" },
            select: { id: true, name: true, email: true, role: true, password: true },
        });
    });

    it("createUser stores the password hash and returns only the id", async () => {
        create.mockResolvedValue({ id: "u1" });

        await expect(
            createUser({ name: "Jane", email: "jane@example.com", passwordHash: "hashed" })
        ).resolves.toEqual({ id: "u1" });
        expect(create).toHaveBeenCalledWith({
            data: { name: "Jane", email: "jane@example.com", password: "hashed" },
            select: { id: true },
        });
    });

    it("updateUserName updates the user by id", async () => {
        update.mockResolvedValue({ id: "u1" });

        await updateUserName("u1", "jane");
        expect(update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { name: "jane" }, select: { id: true } });
    });

    it("propagates database failures", async () => {
        create.mockRejectedValue(new Error("db down"));

        await expect(
            createUser({ name: "Jane", email: "jane@example.com", passwordHash: "hashed" })
        ).rejects.toThrow("db down");
    });
});
