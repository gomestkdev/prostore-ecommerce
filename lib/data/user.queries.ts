import "server-only";
import prisma from "@/db/prisma";
import { runQuery } from "@/lib/data/query";
import { isUniqueConstraintError } from "@/lib/errors";

/**
 * User data access (Prisma). Contains no business rules: hashing, password
 * checks and naming policies live in `lib/services/user.service.ts`.
 * E-mails are never passed as log context; callers log them masked.
 */

/** Columns needed to authenticate a user. Includes the password hash: never send it to the client. */
const credentialsSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    password: true,
} as const;

export type UserCredentialsRecord = {
    id: string;
    name: string;
    email: string;
    role: string;
    password: string | null;
};

export type CreateUserInput = {
    name: string;
    email: string;
    passwordHash: string;
};

/** Finds the user (with password hash) by normalized e-mail. */
export function findUserCredentialsByEmail(email: string): Promise<UserCredentialsRecord | null> {
    return runQuery("findUserCredentialsByEmail", () =>
        prisma.user.findUnique({ where: { email }, select: credentialsSelect })
    );
}

/**
 * Inserts a user. A duplicated e-mail rejects with the Prisma unique
 * constraint error, logged as an expected failure (`warn`).
 */
export function createUser({ name, email, passwordHash }: CreateUserInput): Promise<{ id: string }> {
    return runQuery(
        "createUser",
        () =>
            prisma.user.create({
                data: { name, email, password: passwordHash },
                select: { id: true },
            }),
        {},
        { isExpectedError: isUniqueConstraintError }
    );
}

/** Updates the display name of a user. */
export async function updateUserName(id: string, name: string): Promise<void> {
    await runQuery(
        "updateUserName",
        () => prisma.user.update({ where: { id }, data: { name }, select: { id: true } }),
        { userId: id }
    );
}
