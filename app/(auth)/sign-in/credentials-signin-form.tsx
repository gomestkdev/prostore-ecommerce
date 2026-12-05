"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { signInDefaultValues } from "@/lib/constants";
import { signInWithCredentials, type AuthActionState } from "@/lib/actions/user.actions";

const initialState: AuthActionState = {
    success: false,
    message: "",
};

function SignInButton() {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            disabled={pending}
            className="w-full cursor-pointer"
            variant="default"
        >
            {pending ? "Signing In..." : "Sign In"}
        </Button>
    );
}

export default function CredentialsSignInForm() {
    const [state, formAction] = useActionState(signInWithCredentials, initialState);

    return (
        <form action={formAction}>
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

                <div>
                    <SignInButton />
                </div>

                {state && !state.success && state.message && (
                    <p className="text-center text-sm text-destructive">
                        {state.message}
                    </p>
                )}

                <div className="text-sm text-center text-muted-foreground">
                    Don&apos;t have an account?{" "}
                    <Link
                        href="/sign-up"
                        target="_self"
                        className="link cursor-pointer"
                    >
                        Sign Up
                    </Link>
                </div>
            </div>
        </form>
    );
}
