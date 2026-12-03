import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Link from "next/link";
import Image from "next/image";
import ProductPrice from "@/components/shared/product/product-price";
import { Product } from "@/types";

export default function ProductCard({
    product,
    priority = false,
    }: {
    product: Product;
    priority?: boolean;
}) {
    return (
        <Card className="w-full max-w-sm pt-0 overflow-hidden">
            <CardHeader className="p-0 items-center">
                <Link href={`/product/${product.slug}`} className="w-full">
                    <Image
                        src={product.images[0]}
                        alt={product.name}
                        height={300}
                        width={300}
                        loading={priority ? "eager" : "lazy"}
                        className="w-full h-auto object-cover"
                    />
                </Link>
            </CardHeader>
            <CardContent className="p-4 grid gap-4">
                <div className="text-xs">{product.brand}</div>
                <Link href={`/product/${product.slug}`}>
                    <h2 className="text-sm font-medium">{product.name}</h2>
                </Link>
                <div className="flex-between gap-4">
                    <p>{product.rating} Stars</p>
                    {product.stock > 0 ? (
                        <ProductPrice value={Number(product.price)} />
                    ) : (
                        <p className="text-destructive">Out of stock.</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}