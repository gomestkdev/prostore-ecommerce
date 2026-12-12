"use server";

import { AuthError } from "next-auth";
import { unstable_rethrow } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { actionFailure, actionSuccess } from "@/lib/action-state";
import { ConflictError } from "@/lib/errors";
import { getLogger, maskEmail } from "@/lib/logger";
import { parseFormData, toActionFailure } from "@/lib/server/action";
import { registerUser } from "@/lib/services/user.service";
import { getSafeCallbackUrl } from "@/lib/utils";
import {
    SIGN_IN_FIELD_NAMES,
    SIGN_UP_FIELD_NAMES,
    signInFormSchema,
    signUpFormSchema,
    type SignInField,
    type SignUpField,
} from "@/lib/validator";
import type { ActionState } from "@/types";

/**
 * Authentication server actions. They only orchestrate: validate the
 * `FormData`, call the user service / Auth.js and translate failures into
 * an `ActionState` for the form.
 */

const log = getLogger("user.actions");

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

function isSignUpField(value: string): value is SignUpField {
    return (SIGN_UP_FIELD_NAMES as readonly string[]).includes(value);
}

/** Signs in with e-mail and password, then redirects to the (internal) `callbackUrl`. */
export async function signInWithCredentials(
    _prevState: ActionState<SignInField>,
    formData: FormData
): Promise<ActionState<SignInField>> {
    const parsed = parseFormData(signInFormSchema, formData, SIGN_IN_FIELD_NAMES);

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

        // On success `signIn` throws a redirect, rethrown by `unstable_rethrow`.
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

/** Ends the current session and redirects to the home page. */
export async function signOutUser(): Promise<void> {
    log.info("Sign-out requested");
    await signOut();
}

/** Registers a new user and signs them in, then redirects to the (internal) `callbackUrl`. */
export async function signUpUser(
    _prevState: ActionState<SignUpField>,
    formData: FormData
): Promise<ActionState<SignUpField>> {
    const parsed = parseFormData(signUpFormSchema, formData, SIGN_UP_FIELD_NAMES);

    if (!parsed.success) {
        log.warn({ fields: Object.keys(parsed.state.fieldErrors ?? {}) }, "Sign-up validation failed");
        return parsed.state;
    }

    const { name, email, password } = parsed.data;
    const redirectTo = getSafeCallbackUrl(formData.get("callbackUrl"));
    const values = { name, email };

    try {
        await registerUser({ name, email, password });

        // On success `signIn` throws a redirect, rethrown by `unstable_rethrow`.
        await signIn("credentials", { email, password, redirectTo });

        return actionSuccess("User registered successfully!");
    } catch (error) {
        unstable_rethrow(error);

        if (error instanceof ConflictError) {
            const fieldErrors = isSignUpField(error.field) ? { [error.field]: [error.message] } : undefined;
            return actionFailure(error.message, { values, fieldErrors });
        }

        return toActionFailure(error, {
            log,
            logMessage: "Sign-up failed",
            context: { email: maskEmail(email) },
            values,
        });
    }
}
