"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "children"> & {
    children: ReactNode;
    /** Label shown while the parent form is pending. */
    pendingLabel?: ReactNode;
};

/** Submit button that disables itself (and sets `aria-busy`) while the parent form is submitting. */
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
