import { Suspense, type ReactNode } from "react";
import AuthCard from "@/components/shared/auth/auth-card";
import RedirectIfAuthenticated, {
    type AuthPageSearchParams,
} from "@/components/shared/auth/redirect-if-authenticated";

type AuthPageProps = {
    title: string;
    description: string;
    searchParams: AuthPageSearchParams;
    /** Form displayed to unauthenticated visitors. */
    children: ReactNode;
};

/**
 * Layout shared by the authentication pages: card, redirect of already
 * authenticated users and streaming. The form doubles as the `Suspense`
 * fallback so it shows up immediately in the static shell.
 */
export default function AuthPage({ title, description, searchParams, children }: AuthPageProps) {
    return (
        <AuthCard title={title} description={description}>
            <Suspense fallback={children}>
                <RedirectIfAuthenticated searchParams={searchParams}>{children}</RedirectIfAuthenticated>
            </Suspense>
        </AuthCard>
    );
}
