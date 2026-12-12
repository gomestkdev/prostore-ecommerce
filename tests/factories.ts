import type { Product } from "@/types";

/** Produto de exemplo para testes; sobrescreva apenas o necessário. */
export function buildProduct(overrides: Partial<Product> = {}): Product {
    return {
        id: "00000000-0000-0000-0000-000000000001",
        name: "Polo Sporting Stretch Shirt",
        slug: "polo-sporting-stretch-shirt",
        category: "Men's Dress Shirts",
        brand: "Polo",
        description: "Classic Polo style with modern comfort",
        images: ["/images/sample-products/p1-1.jpg", "/images/sample-products/p1-2.jpg"],
        stock: 5,
        price: "59.99",
        rating: "4.50",
        numReviews: 10,
        isFeatured: true,
        banner: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        ...overrides,
    };
}

/** Monta um `FormData` a partir de um objeto simples. */
export function buildFormData(values: Record<string, string>): FormData {
    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) {
        formData.append(key, value);
    }
    return formData;
}
