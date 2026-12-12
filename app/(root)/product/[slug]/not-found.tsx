import Link from "next/link";
import EmptyState from "@/components/shared/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";

export default function ProductNotFound() {
    return (
        <EmptyState
            className="py-20"
            title="Product not found"
            description="The product you are looking for does not exist or is no longer available."
            action={
                <Button variant="outline" nativeButton={false} render={<Link href={ROUTES.home} />}>
                    Back to products
                </Button>
            }
        />
    );
}
