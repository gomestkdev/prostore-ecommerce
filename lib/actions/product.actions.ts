import { cacheLife } from "next/cache";
import prisma from "@/db/prisma";
import { logger } from "@/lib/logger";
import { convertToPlainObject } from "@/lib/utils";
import { LATEST_PRODUCTS_LIMIT } from "@/lib/constants";

const log = logger.child({ module: "product.actions" });

export async function getLatestProducts() {
    "use cache";
    cacheLife("minutes");

    try {
        log.debug({ limit: LATEST_PRODUCTS_LIMIT }, "Fetching latest products");

        const data = await prisma.product.findMany({
            take: LATEST_PRODUCTS_LIMIT,
            orderBy: { createdAt: "desc" },
        });

        return convertToPlainObject(data);
    } catch (error) {
        log.error({ err: error }, "Failed to fetch latest products");
        throw error;
    }
}

export async function getProductBySlug(slug: string) {
    "use cache";
    cacheLife("minutes");

    try {
        log.debug({ slug }, "Fetching product by slug");

        const data = await prisma.product.findUnique({ where: { slug } });

        if (!data) {
            log.warn({ slug }, "Product not found");
            return null;
        }

        return convertToPlainObject(data);
    } catch (error) {
        log.error({ err: error, slug }, "Failed to fetch product by slug");
        throw error;
    }
}
