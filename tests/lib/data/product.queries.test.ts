// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, findUnique } = vi.hoisted(() => ({ findMany: vi.fn(), findUnique: vi.fn() }));

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/db/prisma", () => ({ default: { product: { findMany, findUnique } } }));

import { cacheTag } from "next/cache";
import { PRODUCTS_CACHE_TAG, getLatestProducts, getProductBySlug, toProduct } from "@/lib/data/product.queries";
import { buildProduct } from "@/tests/factories";

function record() {
    const product = buildProduct();
    return {
        ...product,
        createdAt: new Date(product.createdAt),
        updatedAt: new Date(product.updatedAt),
    };
}

describe("product.queries", () => {
    beforeEach(() => {
        findMany.mockReset();
        findUnique.mockReset();
    });

    it("toProduct serializa datas", () => {
        expect(toProduct(record())).toEqual(buildProduct());
    });

    it("getLatestProducts ordena por data e respeita o limite", async () => {
        findMany.mockResolvedValue([record()]);

        await expect(getLatestProducts(2)).resolves.toEqual([buildProduct()]);
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({ take: 2, orderBy: { createdAt: "desc" } })
        );
        expect(cacheTag).toHaveBeenCalledWith(PRODUCTS_CACHE_TAG);
    });

    it("getLatestProducts usa o limite do ambiente por padrão", async () => {
        findMany.mockResolvedValue([]);
        await getLatestProducts();
        expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 4 }));
    });

    it("getProductBySlug retorna o produto ou null", async () => {
        findUnique.mockResolvedValueOnce(record()).mockResolvedValueOnce(null);

        await expect(getProductBySlug("polo")).resolves.toEqual(buildProduct());
        await expect(getProductBySlug("missing")).resolves.toBeNull();
        expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { slug: "polo" } }));
    });

    it("propaga falhas do banco", async () => {
        findUnique.mockRejectedValue(new Error("db down"));
        await expect(getProductBySlug("x")).rejects.toThrow("db down");
    });
});
