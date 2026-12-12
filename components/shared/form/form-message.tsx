import type { ActionState } from "@/types";
import { cn } from "@/lib/utils";

type FormMessageProps = {
    state: Pick<ActionState, "success" | "message">;
    /** Also show success messages (default: errors only). */
    showSuccess?: boolean;
    className?: string;
};

/** General message returned by a server action (error: `alert`; success: `status`). */
export default function FormMessage({ state, showSuccess = false, className }: FormMessageProps) {
    if (!state.message || (state.success && !showSuccess)) {
        return null;
    }

    return (
        <p
            role={state.success ? "status" : "alert"}
            className={cn(
                "text-center text-sm",
                state.success ? "text-green-700 dark:text-green-400" : "text-destructive",
                className
            )}
        >
            {state.message}
        </p>
    );
}
