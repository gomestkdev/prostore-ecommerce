"use client";

import ErrorState from "@/components/shared/feedback/error-state";

type ErrorPageProps = {
    error: unknown;
    retry: () => void;
};

/** Fronteira de erro das rotas: mensagem genérica, `digest` para suporte e nova tentativa. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
    return (
        <main className="flex min-h-screen items-center justify-center px-4">
            <ErrorState error={error} retry={retry} />
        </main>
    );
}
