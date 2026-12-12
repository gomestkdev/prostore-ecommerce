import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ProductPrice from "@/components/shared/product/product-price";
import ProductImages from "@/components/shared/product/product-images";
import { getProductBySlug } from "@/lib/actions/product.actions";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

export default function ProductDetailsPage({ params }: ProductPageProps) {
    return (
        <Suspense fallback={ <div className={"p-5"}>Loading product...</div> }>
            <ProductDetailsContent params={ params } />
        </Suspense>
    );
}

async function ProductDetailsContent({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);

    if (!product) {
        notFound();
    }

    const price = Number(product.price);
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
                    value={ price }
                    className={"w-fit rounded-full bg-green-100 text-green-800 px-5 py-2"}
                />

                <div className={"mt-4 space-y-2"}>
                    <p className={"font-semibold"}>Description</p>
                    <p>{ product.description }</p>
                </div>
            </div>

            <Card className={"h-fit"}>
                <CardContent className={"p-4 space-y-3"}>
                    <div className={"flex justify-between"}>
                        <span>Price</span>
                        <ProductPrice value={ price } />
                    </div>

                    <div className={"flex justify-between"}>
                        <span>Status</span>
                        { inStock ? (
                            <Badge variant={"outline"}>In Stock</Badge>
                        ) : (
                            <Badge variant={"destructive"}>Out of Stock</Badge>
                        ) }
                    </div>

                    { inStock && (
                        <Button className={"w-full cursor-pointer"}>Add to Cart</Button>
                    ) }
                </CardContent>
            </Card>
        </section>
    );
}
