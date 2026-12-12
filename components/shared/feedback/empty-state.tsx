import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
    title: string;
    description?: string;
    icon?: ReactNode;
    /** Optional action (e.g. a button or link). */
    action?: ReactNode;
    className?: string;
};

/** Generic empty state for lists and searches without results. */
export default function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
    return (
        <div className={cn("flex flex-col items-center justify-center gap-3 py-10 text-center", className)}>
            {icon && <div aria-hidden className="text-muted-foreground">{icon}</div>}
            <p className="font-medium">{title}</p>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
            {action}
        </div>
    );
}
