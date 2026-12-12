import type { Metadata } from "next";
import AuthFooterLink from "@/components/shared/auth/auth-footer-link";
import AuthForm from "@/components/shared/auth/auth-form";
import AuthPage from "@/components/shared/auth/auth-page";
import type { AuthPageSearchParams } from "@/components/shared/auth/redirect-if-authenticated";
import { signInWithCredentials } from "@/lib/actions/user.actions";
import { SIGN_IN_FORM_FIELDS } from "@/lib/constants/auth-forms";
import { ROUTES } from "@/lib/constants/routes";

export const metadata: Metadata = {
    title: "Sign In",
};

type SignInPageProps = {
    searchParams: AuthPageSearchParams;
};

/** Sign-in page composed from the generic authentication building blocks. */
export default function SignInPage({ searchParams }: SignInPageProps) {
    return (
        <AuthPage title="Sign In" description="Sign in to your account" searchParams={searchParams}>
            <AuthForm
                action={signInWithCredentials}
                fields={SIGN_IN_FORM_FIELDS}
                submitLabel="Sign In"
                pendingLabel="Signing In..."
                footer={
                    <AuthFooterLink prompt="Don't have an account?" href={ROUTES.signUp} label="Sign Up" />
                }
            />
        </AuthPage>
    );
}
