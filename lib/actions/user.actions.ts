"use server";

import { unstable_rethrow } from "next/navigation";
import { AuthError } from "next-auth";
import { hash } from "bcrypt-ts-edge";
import prisma from "@/db/prisma";
import { signIn, signOut } from "@/auth";
import { BCRYPT_SALT_ROUNDS } from "@/lib/constants";
import { formatError, isUniqueConstraintError } from "@/lib/errors";
import { logger, maskEmail } from "@/lib/logger";
import { getSafeCallbackUrl } from "@/lib/utils";
import { signInFormSchema, signUpFormSchema } from "@/lib/validator";
import type { AuthActionState } from "@/types";

const log = logger.child({ module: "user.actions" });

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

export async function signInWithCredentials(
    _prevState: AuthActionState,
    formData: FormData
): Promise<AuthActionState> {
    const parsed = signInFormSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });

    if (!parsed.success) {
        const message = parsed.error.issues[0]?.message ?? INVALID_CREDENTIALS_MESSAGE;
        log.warn({ reason: message }, "Sign-in validation failed");
        return { success: false, message };
    }

    const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));
    const maskedEmail = maskEmail(parsed.data.email);

    try {
        log.debug({ email: maskedEmail, redirectTo }, "Credentials sign-in requested");

        // Em caso de sucesso, `signIn` lança um redirect (repassado por `unstable_rethrow`).
        await signIn("credentials", { ...parsed.data, redirectTo });

        return { success: true, message: "Signed in successfully." };
    } catch (error) {
        unstable_rethrow(error);

        if (error instanceof AuthError) {
            log.warn({ email: maskedEmail, type: error.type }, "Credentials sign-in rejected");
            return { success: false, message: INVALID_CREDENTIALS_MESSAGE };
        }

        log.error({ err: error, email: maskedEmail }, "Unexpected error during sign-in");
        return { success: false, message: formatError(error) };
    }
}

export async function signOutUser(): Promise<void> {
    log.info("Sign-out requested");
    await signOut();
}

export async function signUpUser(
    _prevState: AuthActionState,
    formData: FormData
): Promise<AuthActionState> {
    const parsed = signUpFormSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password"),
        confirmPassword: formData.get("confirmPassword"),
    });

    if (!parsed.success) {
        const message = formatError(parsed.error);
        log.warn({ reason: message }, "Sign-up validation failed");
        return { success: false, message };
    }

    const { name, email, password } = parsed.data;
    const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));
    const maskedEmail = maskEmail(email);

    try {
        const hashedPassword = await hash(password, BCRYPT_SALT_ROUNDS);

        const user = await prisma.user.create({
            data: { name, email, password: hashedPassword },
            select: { id: true },
        });

        log.info({ userId: user.id, email: maskedEmail }, "User registered");

        // Em caso de sucesso, `signIn` lança um redirect (repassado por `unstable_rethrow`).
        await signIn("credentials", { email, password, redirectTo });

        return { success: true, message: "User registered successfully!" };
    } catch (error) {
        unstable_rethrow(error);

        if (isUniqueConstraintError(error)) {
            log.warn({ email: maskedEmail }, "Sign-up rejected: e-mail already registered");
        } else {
            log.error({ err: error, email: maskedEmail }, "Sign-up failed");
        }

        return { success: false, message: formatError(error) };
    }
}
