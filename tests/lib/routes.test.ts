// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ROUTES, productPath } from "@/lib/constants/routes";

describe("routes", () => {
    it("define rotas internas", () => {
        expect(ROUTES).toEqual({ home: "/", signIn: "/sign-in", signUp: "/sign-up", cart: "/cart" });
    });

    it("codifica o slug do produto", () => {
        expect(productPath("polo-shirt")).toBe("/product/polo-shirt");
        expect(productPath("a b/c")).toBe("/product/a%20b%2Fc");
    });
});
