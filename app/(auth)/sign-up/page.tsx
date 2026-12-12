import { Suspense } from "react";
import type { Metadata } from "next";
import AuthCard from "@/components/shared/auth/auth-card";
import RedirectIfAuthenticated, {
    type AuthPageSearchParams,
} from "@/components/shared/auth/redirect-if-authenticated";
import SignUpForm from "@/app/(auth)/sign-up/sign-up-form";

export const metadata: Metadata = {
    title: "Sign Up",
};

type SignUpPageProps = {
    searchParams: AuthPageSearchParams;
};

export default function SignUpPage({ searchParams }: SignUpPageProps) {
    return (
        <AuthCard title="Create Account" description="Enter your information below to sign up">
            <Suspense fallback={<SignUpForm />}>
                <RedirectIfAuthenticated searchParams={searchParams}>
                    <SignUpForm />
                </RedirectIfAuthenticated>
            </Suspense>
        </AuthCard>
    );
}
