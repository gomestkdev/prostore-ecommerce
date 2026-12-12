import type { AuthActionState } from "@/types";

type FormMessageProps = {
    state: AuthActionState;
};

/** Exibe a mensagem de erro retornada por uma server action de autenticação. */
export default function FormMessage({ state }: FormMessageProps) {
    if (state.success || !state.message) {
        return null;
    }

    return (
        <p role="alert" className="text-center text-sm text-destructive">
            {state.message}
        </p>
    );
}
