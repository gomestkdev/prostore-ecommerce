import { Suspense } from "react";
import ProductList from "@/components/shared/product/product-list";
import { getLatestProducts } from "@/lib/actions/product.actions";

async function LatestProducts() {
    const latestProducts = await getLatestProducts();

    return (
        <ProductList data={latestProducts} title={"Newest Arrivals"} limit={4} />
    );
}

export default function Homepage() {
    return (
        <>
            <Suspense fallback={<div>Loading...</div>}>
                <LatestProducts />
            </Suspense>
        </>
    );
}