import EmptyState from "@/components/shared/feedback/empty-state";
import ProductCard from "@/components/shared/product/product-card";
import { ABOVE_THE_FOLD_PRODUCTS } from "@/lib/constants";
import type { Product } from "@/types";

type ProductListProps = {
    data: Product[];
    title?: string;
    limit?: number;
    emptyMessage?: string;
};

/** Grade responsiva de produtos com título opcional e estado vazio. */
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
                <div className={"grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"}>
                    { items.map((product, index) => (
                        <ProductCard
                            key={ product.id }
                            product={ product }
                            priority={ index < ABOVE_THE_FOLD_PRODUCTS }
                        />
                    )) }
                </div>
            ) : (
                <EmptyState title={ emptyMessage } />
            ) }
        </section>
    );
}
