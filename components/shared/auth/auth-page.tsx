import { Suspense, type ReactNode } from "react";
import AuthCard from "@/components/shared/auth/auth-card";
import RedirectIfAuthenticated, {
    type AuthPageSearchParams,
} from "@/components/shared/auth/redirect-if-authenticated";

type AuthPageProps = {
    title: string;
    description: string;
    searchParams: AuthPageSearchParams;
    /** Formulário exibido para visitantes não autenticados. */
    children: ReactNode;
};

/**
 * Estrutura comum às páginas de autenticação: card, redirecionamento de
 * usuários já autenticados e streaming. O formulário é usado também como
 * fallback do `Suspense`, para aparecer imediatamente no shell estático.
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
