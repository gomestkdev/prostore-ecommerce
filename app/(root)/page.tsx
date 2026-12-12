import { Suspense } from "react";
import ProductList from "@/components/shared/product/product-list";
import { getLatestProducts } from "@/lib/actions/product.actions";
import { LATEST_PRODUCTS_LIMIT } from "@/lib/constants";

async function LatestProducts() {
    const latestProducts = await getLatestProducts();

    return (
        <ProductList data={ latestProducts } title={"Newest Arrivals"} limit={ LATEST_PRODUCTS_LIMIT } />
    );
}

export default function Homepage() {
    return (
        <Suspense fallback={ <p>Loading...</p> }>
            <LatestProducts />
        </Suspense>
    );
}
