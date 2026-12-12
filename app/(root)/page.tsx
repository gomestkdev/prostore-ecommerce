import { Suspense } from "react";
import ProductList from "@/components/shared/product/product-list";
import { ProductListSkeleton } from "@/components/shared/product/product-skeletons";
import { getLatestProducts } from "@/lib/data/product.queries";

async function LatestProducts() {
    const latestProducts = await getLatestProducts();

    return <ProductList data={ latestProducts } title={"Newest Arrivals"} />;
}

export default function Homepage() {
    return (
        <Suspense fallback={ <ProductListSkeleton /> }>
            <LatestProducts />
        </Suspense>
    );
}
