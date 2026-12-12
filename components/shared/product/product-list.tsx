import EmptyState from "@/components/shared/feedback/empty-state";
import ProductCard from "@/components/shared/product/product-card";
import ProductGrid from "@/components/shared/product/product-grid";
import { ABOVE_THE_FOLD_PRODUCTS } from "@/lib/constants";
import type { Product } from "@/types";

type ProductListProps = {
    data: Product[];
    title?: string;
    limit?: number;
    emptyMessage?: string;
};

/** Responsive product grid with optional title and empty state. */
export default function ProductList({
    data,
    title,
    limit,
    emptyMessage = "No products found.",
}: ProductListProps) {
    const items = limit ? data.slice(0, limit) : data;

    return (
        <section className={"my-10"} aria-label={ title ?? "Products" }>
            { title && <h2 className={"h2-bold mb-4"}>{ title }</h2> }

            { items.length > 0 ? (
                <ProductGrid>
                    { items.map((product, index) => (
                        <ProductCard
                            key={ product.id }
                            product={ product }
                            priority={ index < ABOVE_THE_FOLD_PRODUCTS }
                        />
                    )) }
                </ProductGrid>
            ) : (
                <EmptyState title={ emptyMessage } />
            ) }
        </section>
    );
}
