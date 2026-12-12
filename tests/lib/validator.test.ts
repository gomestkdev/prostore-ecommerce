// @vitest-environment node
import { describe, expect, it } from "vitest";
import { insertProductSchema, signInFormSchema, signUpFormSchema } from "@/lib/validator";

describe("signInFormSchema", () => {
    it("normaliza o e-mail (trim + minúsculas)", () => {
        const result = signInFormSchema.parse({ email: "  USER@Example.COM ", password: "123456" });
        expect(result.email).toBe("user@example.com");
    });

    it("rejeita e-mail inválido e senha curta", () => {
        const result = signInFormSchema.safeParse({ email: "nope", password: "123" });
        expect(result.success).toBe(false);
        expect(result.error?.issues.map((issue) => issue.message)).toEqual([
            "Invalid email address.",
            "Password must be at least 6 characters.",
        ]);
    });
});

describe("signUpFormSchema", () => {
    const valid = {
        name: "Jane Doe",
        email: "jane@example.com",
        password: "secret1",
        confirmPassword: "secret1",
    };

    it("aceita dados válidos", () => {
        expect(signUpFormSchema.safeParse(valid).success).toBe(true);
    });

    it("aponta senhas divergentes no campo confirmPassword", () => {
        const result = signUpFormSchema.safeParse({ ...valid, confirmPassword: "other12" });
        expect(result.error?.issues[0]).toMatchObject({
            message: "Passwords don't match.",
            path: ["confirmPassword"],
        });
    });

    it("exige nome com ao menos 3 caracteres (após trim)", () => {
        const result = signUpFormSchema.safeParse({ ...valid, name: "  ab  " });
        expect(result.error?.issues[0]?.message).toBe("Name must be at least 3 characters.");
    });
});

describe("insertProductSchema", () => {
    const product = {
        name: "Shirt",
        slug: "shirt",
        category: "Men",
        brand: "Polo",
        description: "Nice shirt",
        stock: "5",
        images: ["/a.jpg"],
        isFeatured: false,
        banner: null,
        price: "59.99",
    };

    it("aceita produto válido e converte o estoque", () => {
        expect(insertProductSchema.parse(product).stock).toBe(5);
    });

    it.each(["10", "10.5", "10.50"])("aceita preço %s", (price) => {
        expect(insertProductSchema.safeParse({ ...product, price }).success).toBe(true);
    });

    it.each(["10.555", "abc", "-1", ""])("rejeita preço %j", (price) => {
        expect(insertProductSchema.safeParse({ ...product, price }).success).toBe(false);
    });

    it("exige ao menos uma imagem", () => {
        const result = insertProductSchema.safeParse({ ...product, images: [] });
        expect(result.error?.issues[0]?.message).toBe("Product must have at least one image.");
    });
});
