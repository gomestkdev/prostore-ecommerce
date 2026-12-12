import { Suspense } from "react";
import ProductList from "@/components/shared/product/product-list";
import { ProductListSkeleton } from "@/components/shared/product/product-skeletons";
import { getLatestProducts } from "@/lib/data/product.queries";

/** Streams the newest products inside the page `Suspense` boundary. */
async function LatestProducts() {
    const latestProducts = await getLatestProducts();

    return <ProductList data={ latestProducts } title={"Newest Arrivals"} />;
}

/** Home page: newest arrivals. */
export default function Homepage() {
    return (
        <Suspense fallback={ <ProductListSkeleton /> }>
            <LatestProducts />
        </Suspense>
    );
}
