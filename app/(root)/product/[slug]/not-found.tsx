import EmptyState from "@/components/shared/feedback/empty-state";
import ButtonLink from "@/components/shared/navigation/button-link";
import { ROUTES } from "@/lib/constants/routes";

/** 404 for unknown product slugs (rendered by `notFound()` in the product page). */
export default function ProductNotFound() {
    return (
        <EmptyState
            className="py-20"
            title="Product not found"
            description="The product you are looking for does not exist or is no longer available."
            action={
                <ButtonLink variant="outline" href={ROUTES.home}>
                    Back to products
                </ButtonLink>
            }
        />
    );
}
