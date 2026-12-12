"use client";

import "@/styles/globals.css";
import ErrorState from "@/components/shared/feedback/error-state";

type GlobalErrorProps = {
    error: unknown;
    retry: () => void;
};

/** Substitui o layout raiz quando o próprio layout falha; precisa declarar `<html>` e `<body>`. */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
    return (
        <html lang="en">
            <body className="flex min-h-screen items-center justify-center px-4">
                <ErrorState error={error} retry={retry} />
            </body>
        </html>
    );
}
