"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ErrorStateProps = {
    error: unknown;
    retry?: () => void;
    title?: string;
    description?: string;
    className?: string;
};

/** Identificador do erro gerado pelo Next.js, para correlação com `logs/app.log`. */
export function getErrorDigest(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "digest" in error) {
        const { digest } = error as { digest?: unknown };
        return typeof digest === "string" ? digest : undefined;
    }
    return undefined;
}

/**
 * Tela de erro reutilizável pelos `error.tsx`. Exibe apenas mensagem genérica
 * e o `digest`: detalhes internos ficam no log do servidor.
 */
export default function ErrorState({
    error,
    retry,
    title = "Something went wrong",
    description = "An unexpected error occurred. Please try again.",
    className,
}: ErrorStateProps) {
    const digest = getErrorDigest(error);

    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div role="alert" className={cn("flex flex-col items-center justify-center gap-4 py-16 text-center", className)}>
            <h1 className="h3-bold">{title}</h1>
            <p className="text-muted-foreground">{description}</p>
            {digest && <p className="text-xs text-muted-foreground">Reference: {digest}</p>}
            {retry && (
                <Button variant="outline" className="cursor-pointer" onClick={() => retry()}>
                    Try again
                </Button>
            )}
        </div>
    );
}
