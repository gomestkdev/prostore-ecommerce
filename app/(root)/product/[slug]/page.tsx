import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ProductImages from "@/components/shared/product/product-images";
import ProductPrice from "@/components/shared/product/product-price";
import { ProductDetailsSkeleton } from "@/components/shared/product/product-skeletons";
import StockBadge from "@/components/shared/product/stock-badge";
import { getProductBySlug } from "@/lib/data/product.queries";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

/** Product title, description and Open Graph image (reuses the cached query). */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { slug } = await params;
    const product = await getProductBySlug(slug);

    if (!product) {
        return { title: "Product not found" };
    }

    return {
        title: product.name,
        description: product.description,
        openGraph: {
            title: product.name,
            description: product.description,
            images: product.images.slice(0, 1),
        },
    };
}

/** Product details page; data streams inside `Suspense`. */
export default function ProductDetailsPage({ params }: ProductPageProps) {
    return (
        <Suspense fallback={ <ProductDetailsSkeleton /> }>
            <ProductDetailsContent params={ params } />
        </Suspense>
    );
}

/** Loads the product and renders gallery, details and purchase card; unknown slugs trigger `notFound()`. */
async function ProductDetailsContent({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);

    if (!product) {
        notFound();
    }

    const inStock = product.stock > 0;

    return (
        <section className={"grid grid-cols-1 md:grid-cols-5 gap-6"}>
            <ProductImages images={ product.images } alt={ product.name } className={"col-span-2"} />

            <div className={"col-span-2 p-5 flex flex-col gap-6"}>
                <p className={"text-sm text-muted-foreground"}>
                    { product.brand } { product.category }
                </p>
                <h1 className={"h3-bold"}>{ product.name }</h1>
                <p>
                    { product.rating } of { product.numReviews } Reviews
                </p>

                <ProductPrice
                    value={ product.price }
                    className={"w-fit rounded-full bg-green-100 text-green-800 px-5 py-2"}
                />

                <div className={"mt-4 space-y-2"}>
                    <h2 className={"font-semibold"}>Description</h2>
                    <p>{ product.description }</p>
                </div>
            </div>

            <Card className={"h-fit"}>
                <CardContent className={"p-4 space-y-3"}>
                    <div className={"flex justify-between"}>
                        <span>Price</span>
                        <ProductPrice value={ product.price } />
                    </div>

                    <div className={"flex justify-between"}>
                        <span>Status</span>
                        <StockBadge stock={ product.stock } />
                    </div>

                    { inStock && (
                        <Button className={"w-full cursor-pointer"}>Add to Cart</Button>
                    ) }
                </CardContent>
            </Card>
        </section>
    );
}
