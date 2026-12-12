import type { ComponentProps } from "react";
import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ButtonLinkProps = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

/**
 * Navigation link styled as a button. Keeps link semantics (`<a href>`) for
 * assistive technologies, unlike `<Button render={<Link />}>`, which adds
 * `role="button"` to the anchor.
 */
export default function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
    return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
