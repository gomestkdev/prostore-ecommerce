import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type LoadingStateProps = {
    /** Text announced to screen readers. */
    label?: string;
    /** Visual content (skeleton); defaults to the `label` text. */
    children?: ReactNode;
    className?: string;
};

/** Accessible loading region (`role="status"` + `aria-busy`) used as a `Suspense` fallback. */
export default function LoadingState({ label = "Loading...", children, className }: LoadingStateProps) {
    return (
        <div role="status" aria-busy="true" aria-live="polite" className={cn(className)}>
            <span className="sr-only">{label}</span>
            {children ?? <p aria-hidden className="p-5 text-muted-foreground">{label}</p>}
        </div>
    );
}
