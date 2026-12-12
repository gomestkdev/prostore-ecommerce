import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import prisma from "@/db/prisma";
import { env } from "@/lib/env/server";
import { runQuery } from "@/lib/data/query";
import { serialize } from "@/lib/serialize";
import type { Product } from "@/types";

/**
 * Product queries (read-only), cached with `"use cache"`.
 * Future mutations must invalidate the `PRODUCTS_CACHE_TAG` tag.
 */

export const PRODUCTS_CACHE_TAG = "products";

/** Columns exposed to the UI: new columns are not leaked by default. */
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

/** Record returned by Prisma (dates as `Date`; decimals already converted by the client extension). */
export type ProductRecord = Omit<Product, "createdAt" | "updatedAt"> & {
    createdAt: Date;
    updatedAt: Date;
};

/** Converts a Prisma record into a plain, serializable `Product`. */
export function toProduct(record: ProductRecord): Product {
    return serialize(record);
}

/** Most recent products, newest first (`LATEST_PRODUCTS_LIMIT` by default). */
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

/** Product by slug, or `null` when it does not exist. */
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
