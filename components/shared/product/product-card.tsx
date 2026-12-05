import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import ProductPrice from "@/components/shared/product/product-price";
import { Product } from "@/types";

type ProductCardProps = {
    product: Product;
    priority?: boolean;
};

export default function ProductCard({ product, priority = false }: ProductCardProps) {
    const productUrl = `/product/${product.slug}`;

    return (
        <Card className={"w-full max-w-sm pt-0 overflow-hidden"}>
            <CardHeader className={"p-0"}>
                <Link href={ productUrl } className={"w-full"}>
                    <Image
                        src={ product.images[0] }
                        alt={ product.name }
                        height={ 300 }
                        width={ 300 }
                        loading={ priority ? "eager" : "lazy" }
                        className={"w-full h-auto object-cover"}
                    />
                </Link>
            </CardHeader>

            <CardContent className={"p-4 grid gap-4"}>
                <p className={"text-xs text-muted-foreground"}>{ product.brand }</p>

                <Link href={ productUrl }>
                    <h2 className={"text-sm font-medium"}>{ product.name }</h2>
                </Link>

                <div className={"flex-between gap-4"}>
                    <p>{ product.rating } Stars</p>
                    { product.stock > 0 ? (
                        <ProductPrice value={ Number(product.price) } />
                    ) : (
                        <p className={"text-destructive"}>Out of stock.</p>
                    ) }
                </div>
            </CardContent>
        </Card>
    );
}