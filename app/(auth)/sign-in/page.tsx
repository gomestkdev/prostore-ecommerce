import { Suspense } from "react";
import type { Metadata } from "next";
import AuthCard from "@/components/shared/auth/auth-card";
import RedirectIfAuthenticated, {
    type AuthPageSearchParams,
} from "@/components/shared/auth/redirect-if-authenticated";
import CredentialsSignInForm from "@/app/(auth)/sign-in/credentials-signin-form";

export const metadata: Metadata = {
    title: "Sign In",
};

type SignInPageProps = {
    searchParams: AuthPageSearchParams;
};

export default function SignInPage({ searchParams }: SignInPageProps) {
    return (
        <AuthCard title="Sign In" description="Sign in to your account">
            <Suspense fallback={<CredentialsSignInForm />}>
                <RedirectIfAuthenticated searchParams={searchParams}>
                    <CredentialsSignInForm />
                </RedirectIfAuthenticated>
            </Suspense>
        </AuthCard>
    );
}
