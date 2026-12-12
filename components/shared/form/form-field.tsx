import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = Omit<ComponentProps<"input">, "id" | "name"> & {
    name: string;
    label: string;
    /** Id do input; padrão: `name`. */
    id?: string;
    description?: string;
    /** Mensagens de erro do campo; a primeira é exibida. */
    errors?: string[];
    containerClassName?: string;
};

/**
 * Campo `Label + Input` acessível: associa rótulo, descrição e erro ao input
 * via `htmlFor`, `aria-describedby` e `aria-invalid`.
 */
export default function FormField({
    name,
    label,
    id = name,
    description,
    errors,
    containerClassName,
    ...inputProps
}: FormFieldProps) {
    const error = errors?.[0];
    const descriptionId = description ? `${id}-description` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

    return (
        <div className={cn("space-y-2", containerClassName)}>
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                name={name}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                {...inputProps}
            />
            {description && (
                <p id={descriptionId} className="text-xs text-muted-foreground">
                    {description}
                </p>
            )}
            {error && (
                <p id={errorId} className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
