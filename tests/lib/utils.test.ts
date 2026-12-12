// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getSafeCallbackUrl } from "@/lib/utils";

describe("getSafeCallbackUrl", () => {
    it.each(["/", "/product/abc", "/cart?step=2", "/a/b#hash"])("accepts internal path %s", (value) => {
        expect(getSafeCallbackUrl(value)).toBe(value);
    });

    it.each([
        "https://evil.example",
        "http://evil.example/path",
        "//evil.example",
        "/\\evil.example",
        "javascript:alert(1)",
        "product/abc",
        "",
        "/\t/evil.example",
        "/\n/evil.example",
    ])("rejeita valor inseguro %j", (value) => {
        expect(getSafeCallbackUrl(value)).toBe("/");
    });

    it.each([null, undefined, 42, {}, []])("rejects non-string value %j", (value) => {
        expect(getSafeCallbackUrl(value)).toBe("/");
    });

    it("uses the given fallback", () => {
        expect(getSafeCallbackUrl("https://evil.example", "/sign-in")).toBe("/sign-in");
    });
});
