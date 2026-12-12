import type { Metadata } from "next";
import AuthFooterLink from "@/components/shared/auth/auth-footer-link";
import AuthForm from "@/components/shared/auth/auth-form";
import AuthPage from "@/components/shared/auth/auth-page";
import type { AuthPageSearchParams } from "@/components/shared/auth/redirect-if-authenticated";
import { signUpUser } from "@/lib/actions/user.actions";
import { SIGN_UP_FORM_FIELDS } from "@/lib/constants/auth-forms";
import { ROUTES } from "@/lib/constants/routes";

export const metadata: Metadata = {
    title: "Sign Up",
};

type SignUpPageProps = {
    searchParams: AuthPageSearchParams;
};

/** Sign-up page composed from the generic authentication building blocks. */
export default function SignUpPage({ searchParams }: SignUpPageProps) {
    return (
        <AuthPage
            title="Create Account"
            description="Enter your information below to sign up"
            searchParams={searchParams}
        >
            <AuthForm
                action={signUpUser}
                fields={SIGN_UP_FORM_FIELDS}
                submitLabel="Sign Up"
                pendingLabel="Submitting..."
                footer={
                    <AuthFooterLink prompt="Already have an account?" href={ROUTES.signIn} label="Sign In" />
                }
            />
        </AuthPage>
    );
}
