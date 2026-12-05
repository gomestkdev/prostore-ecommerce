import ProductCard from "@/components/shared/product/product-card";
import { Product } from "@/types";

type ProductListProps = {
    data: Product[];
    title?: string;
    limit?: number;
};

export default function ProductList({ data, title, limit }: ProductListProps) {
    const limitedData = limit ? data.slice(0, limit) : data;

    return (
        <section className={"my-10"}>
            { title && <h2 className={"h2-bold mb-4"}>{ title }</h2> }

            { limitedData.length > 0 ? (
                <div className={"grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"}>
                    { limitedData.map((product, index) => (
                        <ProductCard
                            key={ product.slug }
                            product={ product }
                            priority={ index < 4 }
                        />
                    )) }
                </div>
            ) : (
                <p>No products found.</p>
            ) }
        </section>
    );
}
