import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getSafeCallbackUrl } from "@/lib/utils";

export type AuthPageSearchParams = Promise<{
    callbackUrl?: string;
}>;

type RedirectIfAuthenticatedProps = {
    searchParams: AuthPageSearchParams;
    children: ReactNode;
};

/**
 * Redireciona usuários já autenticados para o `callbackUrl` (somente caminhos
 * internos) ou para a home. Deve ser renderizado dentro de `<Suspense>`,
 * pois lê cookies da requisição.
 */
export default async function RedirectIfAuthenticated({
    searchParams,
    children,
}: RedirectIfAuthenticatedProps) {
    await connection();
    const { callbackUrl } = await searchParams;
    const session = await auth();

    if (session) {
        redirect(getSafeCallbackUrl(callbackUrl));
    }

    return children;
}
