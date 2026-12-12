import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Bloco de carregamento animado (base dos skeletons de página). */
export default function Skeleton({ className, ...props }: ComponentProps<"div">) {
    return <div aria-hidden className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}
