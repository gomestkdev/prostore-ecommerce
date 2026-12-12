import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import prisma from "@/db/prisma";
import { env } from "@/lib/env/server";
import { runQuery } from "@/lib/data/query";
import { serialize } from "@/lib/serialize";
import type { Product } from "@/types";

/**
 * Consultas de produtos (somente leitura), cacheadas com `"use cache"`.
 * Mutações futuras devem invalidar a tag `PRODUCTS_CACHE_TAG`.
 */

export const PRODUCTS_CACHE_TAG = "products";

/** Campos expostos à interface: evita vazar colunas futuras por padrão. */
const productSelect = {
    id: true,
    name: true,
    slug: true,
    category: true,
    brand: true,
    description: true,
    images: true,
    stock: true,
    price: true,
    rating: true,
    numReviews: true,
    isFeatured: true,
    banner: true,
    createdAt: true,
    updatedAt: true,
} as const;

/** Registro retornado pelo Prisma (datas como `Date`; decimais já convertidos pela extensão do client). */
export type ProductRecord = Omit<Product, "createdAt" | "updatedAt"> & {
    createdAt: Date;
    updatedAt: Date;
};

/** Converte o registro do Prisma em `Product` plano e serializável. */
export function toProduct(record: ProductRecord): Product {
    return serialize(record);
}

export async function getLatestProducts(limit: number = env.LATEST_PRODUCTS_LIMIT): Promise<Product[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag(PRODUCTS_CACHE_TAG);

    const records = await runQuery(
        "getLatestProducts",
        () =>
            prisma.product.findMany({
                select: productSelect,
                take: limit,
                orderBy: { createdAt: "desc" },
            }),
        { limit }
    );

    return records.map(toProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
    "use cache";
    cacheLife("minutes");
    cacheTag(PRODUCTS_CACHE_TAG, `product:${slug}`);

    const record = await runQuery(
        "getProductBySlug",
        () => prisma.product.findUnique({ select: productSelect, where: { slug } }),
        { slug }
    );

    return record ? toProduct(record) : null;
}
