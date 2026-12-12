// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
    SIGN_IN_FIELD_NAMES,
    SIGN_UP_FIELD_NAMES,
    insertProductSchema,
    signInFormSchema,
    signUpFormSchema,
} from "@/lib/validator";

describe("form field names", () => {
    it("are derived from the schemas", () => {
        expect(SIGN_IN_FIELD_NAMES).toEqual(["email", "password"]);
        expect(SIGN_UP_FIELD_NAMES).toEqual(["name", "email", "password", "confirmPassword"]);
    });
});

describe("signInFormSchema", () => {
    it("normalizes the e-mail (trim + lower case)", () => {
        const result = signInFormSchema.parse({ email: "  USER@Example.COM ", password: "123456" });
        expect(result.email).toBe("user@example.com");
    });

    it("rejects an invalid e-mail and a short password", () => {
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

    it("accepts valid data", () => {
        expect(signUpFormSchema.safeParse(valid).success).toBe(true);
    });

    it("reports mismatched passwords on confirmPassword", () => {
        const result = signUpFormSchema.safeParse({ ...valid, confirmPassword: "other12" });
        expect(result.error?.issues[0]).toMatchObject({
            message: "Passwords don't match.",
            path: ["confirmPassword"],
        });
    });

    it("requires a name with at least 3 characters (after trim)", () => {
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

    it("accepts a valid product and coerces stock", () => {
        expect(insertProductSchema.parse(product).stock).toBe(5);
    });

    it.each(["10", "10.5", "10.50"])("accepts price %s", (price) => {
        expect(insertProductSchema.safeParse({ ...product, price }).success).toBe(true);
    });

    it.each(["10.555", "abc", "-1", ""])("rejects price %j", (price) => {
        expect(insertProductSchema.safeParse({ ...product, price }).success).toBe(false);
    });

    it("requires at least one image", () => {
        const result = insertProductSchema.safeParse({ ...product, images: [] });
        expect(result.error?.issues[0]?.message).toBe("Product must have at least one image.");
    });
});
