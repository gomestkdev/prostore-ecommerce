"use client";

import { useActionState } from "react";
import Link from "next/link";
import FormMessage from "@/components/shared/auth/form-message";
import SubmitButton from "@/components/shared/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCallbackUrl } from "@/hooks/use-callback-url";
import { signInWithCredentials } from "@/lib/actions/user.actions";
import { initialAuthActionState, signInDefaultValues } from "@/lib/constants";

export default function CredentialsSignInForm() {
    const [state, formAction] = useActionState(signInWithCredentials, initialAuthActionState);
    const callbackUrl = useCallbackUrl();

    return (
        <form action={formAction}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <div className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        defaultValue={signInDefaultValues.email}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        defaultValue={signInDefaultValues.password}
                    />
                </div>

                <SubmitButton pendingLabel="Signing In...">Sign In</SubmitButton>

                <FormMessage state={state} />

                <div className="text-sm text-center text-muted-foreground">
                    Don&apos;t have an account?{" "}
                    <Link href="/sign-up" className="link cursor-pointer">
                        Sign Up
                    </Link>
                </div>
            </div>
        </form>
    );
}
