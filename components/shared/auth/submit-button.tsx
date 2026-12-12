"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = {
    children: ReactNode;
    pendingLabel: string;
};

/** Botão de envio que se desabilita enquanto o formulário pai está pendente. */
export default function SubmitButton({ children, pendingLabel }: SubmitButtonProps) {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            disabled={pending}
            className="w-full cursor-pointer"
            variant="default"
        >
            {pending ? pendingLabel : children}
        </Button>
    );
}
