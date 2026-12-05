"use server";

import { unstable_rethrow } from "next/navigation";
import { signInFormSchema } from "@/lib/validator";
import { signIn, signOut } from "@/auth";
import { logger } from "@/lib/logger";

const log = logger.child({ module: "user.actions" });

export type AuthActionState = {
    success: boolean;
    message: string;
};

export async function signInWithCredentials(
    _prevState: AuthActionState,
    formData: FormData
): Promise<AuthActionState> {
    const parsed = signInFormSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });

    if (!parsed.success) {
        const message = parsed.error.issues[0]?.message ?? "Invalid email or password.";
        log.warn({ reason: message }, "Sign-in validation failed");
        return {
            success: false,
            message,
        };
    }

    try {
        await signIn("credentials", parsed.data);

        log.info({ email: parsed.data.email }, "User signed in via credentials");

        return {
            success: true,
            message: "Signed in successfully.",
        };
    } catch (error) {
        unstable_rethrow(error);

        log.warn({ err: error, email: parsed.data.email }, "Credentials sign-in rejected");

        return {
            success: false,
            message: "Invalid email or password.",
        };
    }
}

export async function signOutUser() {
    log.info("Signing out user");
    await signOut();
}
