"use server";

import { AuthError } from "next-auth";
import { unstable_rethrow } from "next/navigation";
import { hash } from "bcrypt-ts-edge";
import prisma from "@/db/prisma";
import { signIn, signOut } from "@/auth";
import { actionFailure, actionSuccess } from "@/lib/action-state";
import { BCRYPT_SALT_ROUNDS } from "@/lib/constants";
import { formatError, isUniqueConstraintError } from "@/lib/errors";
import { getLogger, maskEmail } from "@/lib/logger";
import { parseFormData, toActionFailure } from "@/lib/server/action";
import { getSafeCallbackUrl } from "@/lib/utils";
import { signInFormSchema, signUpFormSchema } from "@/lib/validator";
import type { ActionState } from "@/types";

const log = getLogger("user.actions");

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

const SIGN_IN_FIELDS = ["email", "password"] as const;
const SIGN_UP_FIELDS = ["name", "email", "password", "confirmPassword"] as const;

export type SignInField = (typeof SIGN_IN_FIELDS)[number];
export type SignUpField = (typeof SIGN_UP_FIELDS)[number];

export async function signInWithCredentials(
    _prevState: ActionState<SignInField>,
    formData: FormData
): Promise<ActionState<SignInField>> {
    const parsed = parseFormData(signInFormSchema, formData, SIGN_IN_FIELDS);

    if (!parsed.success) {
        log.warn({ fields: Object.keys(parsed.state.fieldErrors ?? {}) }, "Sign-in validation failed");
        return parsed.state;
    }

    const { email } = parsed.data;
    const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));
    const maskedEmail = maskEmail(email);
    const values = { email };

    try {
        log.debug({ email: maskedEmail, redirectTo }, "Credentials sign-in requested");

        // Em caso de sucesso, `signIn` lança um redirect (repassado por `unstable_rethrow`).
        await signIn("credentials", { ...parsed.data, redirectTo });

        return actionSuccess("Signed in successfully.");
    } catch (error) {
        unstable_rethrow(error);

        if (error instanceof AuthError) {
            log.warn({ email: maskedEmail, type: error.type }, "Credentials sign-in rejected");
            return actionFailure(INVALID_CREDENTIALS_MESSAGE, { values });
        }

        return toActionFailure(error, {
            log,
            logMessage: "Unexpected error during sign-in",
            context: { email: maskedEmail },
            values,
        });
    }
}

export async function signOutUser(): Promise<void> {
    log.info("Sign-out requested");
    await signOut();
}

export async function signUpUser(
    _prevState: ActionState<SignUpField>,
    formData: FormData
): Promise<ActionState<SignUpField>> {
    const parsed = parseFormData(signUpFormSchema, formData, SIGN_UP_FIELDS);

    if (!parsed.success) {
        log.warn({ fields: Object.keys(parsed.state.fieldErrors ?? {}) }, "Sign-up validation failed");
        return parsed.state;
    }

    const { name, email, password } = parsed.data;
    const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));
    const maskedEmail = maskEmail(email);
    const values = { name, email };

    try {
        const hashedPassword = await hash(password, BCRYPT_SALT_ROUNDS);

        const user = await prisma.user.create({
            data: { name, email, password: hashedPassword },
            select: { id: true },
        });

        log.info({ userId: user.id, email: maskedEmail }, "User registered");

        // Em caso de sucesso, `signIn` lança um redirect (repassado por `unstable_rethrow`).
        await signIn("credentials", { email, password, redirectTo });

        return actionSuccess("User registered successfully!");
    } catch (error) {
        unstable_rethrow(error);

        if (isUniqueConstraintError(error)) {
            log.warn({ email: maskedEmail }, "Sign-up rejected: e-mail already registered");
            const message = formatError(error);
            return actionFailure(message, { values, fieldErrors: { email: [message] } });
        }

        return toActionFailure(error, {
            log,
            logMessage: "Sign-up failed",
            context: { email: maskedEmail },
            values,
        });
    }
}
