"use client";

import { useActionState } from "react";
import Link from "next/link";
import FormMessage from "@/components/shared/auth/form-message";
import SubmitButton from "@/components/shared/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCallbackUrl } from "@/hooks/use-callback-url";
import { signUpUser } from "@/lib/actions/user.actions";
import { initialAuthActionState, signUpDefaultValues } from "@/lib/constants";

export default function SignUpForm() {
    const [state, formAction] = useActionState(signUpUser, initialAuthActionState);
    const callbackUrl = useCallbackUrl();

    return (
        <form action={formAction}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <div className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        defaultValue={signUpDefaultValues.name}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        defaultValue={signUpDefaultValues.email}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        required
                        autoComplete="new-password"
                        defaultValue={signUpDefaultValues.password}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm password</Label>
                    <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        required
                        autoComplete="new-password"
                        defaultValue={signUpDefaultValues.confirmPassword}
                    />
                </div>

                <SubmitButton pendingLabel="Submitting...">Sign Up</SubmitButton>

                <FormMessage state={state} />

                <div className="text-sm text-center text-muted-foreground">
                    Already have an account?{" "}
                    <Link href="/sign-in" className="link cursor-pointer">
                        Sign In
                    </Link>
                </div>
            </div>
        </form>
    );
}
