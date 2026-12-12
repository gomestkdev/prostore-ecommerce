import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type LoadingStateProps = {
    /** Texto anunciado a leitores de tela. */
    label?: string;
    /** Conteúdo visual (skeleton); padrão: texto do `label`. */
    children?: ReactNode;
    className?: string;
};

/** Região de carregamento acessível (`role="status"` + `aria-busy`) usada como fallback de `Suspense`. */
export default function LoadingState({ label = "Loading...", children, className }: LoadingStateProps) {
    return (
        <div role="status" aria-busy="true" aria-live="polite" className={cn(className)}>
            <span className="sr-only">{label}</span>
            {children ?? <p aria-hidden className="p-5 text-muted-foreground">{label}</p>}
        </div>
    );
}
