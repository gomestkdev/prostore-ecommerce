import { cacheLife } from "next/cache";
import prisma from "@/db/prisma";
import { convertToPlainObject } from "@/lib/utils";
import { LATEST_PRODUCTS_LIMIT } from "@/lib/constants";

export async function getLatestProducts() {
    "use cache";
    cacheLife("minutes");

    const data = await prisma.product.findMany({
        take: LATEST_PRODUCTS_LIMIT,
        orderBy: { createdAt: "desc" },
    });

    return convertToPlainObject(data);
}

export async function getProductBySlug(slug: string) {
    "use cache";
    cacheLife("minutes");

    const data = await prisma.product.findUnique({ where: { slug } });
    return data ? convertToPlainObject(data) : null;
}
