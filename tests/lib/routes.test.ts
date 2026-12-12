// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ROUTES, productPath } from "@/lib/constants/routes";

describe("routes", () => {
    it("defines internal routes", () => {
        expect(ROUTES).toEqual({ home: "/", signIn: "/sign-in", signUp: "/sign-up", cart: "/cart" });
    });

    it("encodes the product slug", () => {
        expect(productPath("polo-shirt")).toBe("/product/polo-shirt");
        expect(productPath("a b/c")).toBe("/product/a%20b%2Fc");
    });
});
