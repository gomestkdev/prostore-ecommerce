"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "children"> & {
    children: ReactNode;
    /** Rótulo exibido enquanto o formulário pai está pendente. */
    pendingLabel?: ReactNode;
};

/** Botão de envio que se desabilita (e sinaliza `aria-busy`) durante o envio do formulário pai. */
export default function SubmitButton({
    children,
    pendingLabel,
    disabled,
    className,
    ...props
}: SubmitButtonProps) {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            disabled={pending || disabled}
            aria-busy={pending || undefined}
            className={cn("w-full cursor-pointer", className)}
            {...props}
        >
            {pending && pendingLabel ? pendingLabel : children}
        </Button>
    );
}
