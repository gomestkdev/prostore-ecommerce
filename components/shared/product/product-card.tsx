import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import ProductPrice from "@/components/shared/product/product-price";
import { productPath } from "@/lib/constants/routes";
import type { Product } from "@/types";

type ProductCardProps = {
    product: Product;
    /** Load the image eagerly (above-the-fold cards). */
    priority?: boolean;
};

/** Product summary card (image, brand, name, rating and price or stock status). */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
    const href = productPath(product.slug);

    return (
        <Card className={"w-full max-w-sm pt-0 overflow-hidden"}>
            <CardHeader className={"p-0"}>
                <Link href={ href } className={"w-full"} tabIndex={ -1 } aria-hidden>
                    <Image
                        src={ product.images[0] }
                        alt={ product.name }
                        height={ 300 }
                        width={ 300 }
                        sizes={"(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"}
                        loading={ priority ? "eager" : "lazy" }
                        fetchPriority={ priority ? "high" : undefined }
                        className={"w-full h-auto object-cover"}
                    />
                </Link>
            </CardHeader>

            <CardContent className={"p-4 grid gap-4"}>
                <p className={"text-xs text-muted-foreground"}>{ product.brand }</p>

                <Link href={ href }>
                    <h2 className={"text-sm font-medium"}>{ product.name }</h2>
                </Link>

                <div className={"flex-between gap-4"}>
                    <p>{ product.rating } Stars</p>
                    { product.stock > 0 ? (
                        <ProductPrice value={ product.price } />
                    ) : (
                        <p className={"text-destructive"}>Out of stock.</p>
                    ) }
                </div>
            </CardContent>
        </Card>
    );
}
