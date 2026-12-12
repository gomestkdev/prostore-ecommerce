import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Animated loading block (building block of the page skeletons). */
export default function Skeleton({ className, ...props }: ComponentProps<"div">) {
    return <div aria-hidden className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}
