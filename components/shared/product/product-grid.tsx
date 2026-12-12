import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ProductGridProps = {
    children: ReactNode;
    className?: string;
};

/** Responsive product grid (1 → 4 columns), shared by the product list and its skeleton. */
export default function ProductGrid({ children, className }: ProductGridProps) {
    return (
        <div className={cn("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4", className)}>
            {children}
        </div>
    );
}
