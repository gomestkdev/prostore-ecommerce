import "server-only";
import { compare, hash } from "bcrypt-ts-edge";
import { BCRYPT_SALT_ROUNDS, DEFAULT_USER_NAME } from "@/lib/constants";
import {
    createUser,
    findUserCredentialsByEmail,
    updateUserName,
} from "@/lib/data/user.queries";
import { ConflictError, formatError, getUniqueConstraintField, isUniqueConstraintError } from "@/lib/errors";
import { getLogger, maskEmail } from "@/lib/logger";
import type { SignInFormInput, SignUpFormInput } from "@/lib/validator";
import type { AuthUser } from "@/types";

/**
 * User business rules: registration, credential verification and display
 * name policy. Used by server actions and by the Auth.js configuration;
 * persistence is delegated to `lib/data/user.queries.ts`.
 */

const log = getLogger("user.service");

export type RegisterUserInput = Pick<SignUpFormInput, "name" | "email" | "password">;

/**
 * Creates a user with a bcrypt-hashed password.
 *
 * @throws {ConflictError} when the e-mail is already registered.
 */
export async function registerUser({ name, email, password }: RegisterUserInput): Promise<{ id: string }> {
    const passwordHash = await hash(password, BCRYPT_SALT_ROUNDS);

    try {
        const user = await createUser({ name, email, passwordHash });
        log.info({ userId: user.id, email: maskEmail(email) }, "User registered");
        return user;
    } catch (error) {
        if (isUniqueConstraintError(error)) {
            log.warn({ email: maskEmail(email) }, "Registration rejected: e-mail already registered");
            throw new ConflictError(getUniqueConstraintField(error.meta) ?? "email", formatError(error));
        }
        throw error;
    }
}

/**
 * Checks e-mail and password. Returns the user without the password hash,
 * or `null` when the user does not exist, has no password (OAuth-only
 * account) or the password does not match.
 */
export async function verifyCredentials({ email, password }: SignInFormInput): Promise<AuthUser | null> {
    const user = await findUserCredentialsByEmail(email);

    if (!user?.password) {
        log.warn({ email: maskEmail(email) }, "Sign-in failed: user not found or has no password");
        return null;
    }

    const isMatch = await compare(password, user.password);

    if (!isMatch) {
        log.warn({ userId: user.id }, "Sign-in failed: invalid password");
        return null;
    }

    log.info({ userId: user.id }, "User authenticated successfully");

    return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Display name derived from the e-mail prefix: `jane.doe@example.com` → `jane.doe`. */
export function deriveNameFromEmail(email: string): string {
    return email.split("@")[0];
}

/**
 * Users created without a name receive the schema default (`NO_NAME`). On
 * sign-in, replaces it with the e-mail prefix and persists the change.
 * Returns the new name, or `null` when no change was needed.
 */
export async function replaceDefaultUserName(user: {
    id?: string;
    name?: string | null;
    email?: string | null;
}): Promise<string | null> {
    if (user.name !== DEFAULT_USER_NAME || !user.id || !user.email) {
        return null;
    }

    const name = deriveNameFromEmail(user.email);
    await updateUserName(user.id, name);
    log.info({ userId: user.id }, "Default user name replaced with e-mail prefix");

    return name;
}
