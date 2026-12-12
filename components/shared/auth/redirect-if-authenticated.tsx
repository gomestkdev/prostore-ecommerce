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
 * Redirects authenticated users to the `callbackUrl` (internal paths only)
 * or to the home page. Must be rendered inside `<Suspense>` because it reads
 * request cookies.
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
