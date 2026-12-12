import type { ActionState } from "@/types";
import { cn } from "@/lib/utils";

type FormMessageProps = {
    state: Pick<ActionState, "success" | "message">;
    /** Exibe também mensagens de sucesso (padrão: apenas erros). */
    showSuccess?: boolean;
    className?: string;
};

/** Mensagem geral retornada por uma server action (erro: `alert`; sucesso: `status`). */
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
