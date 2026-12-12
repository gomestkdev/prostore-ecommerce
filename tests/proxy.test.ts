// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { REQUEST_ID_HEADER, config, proxy } from "@/proxy";

describe("proxy", () => {
    it("generates a request id and returns it in the response", () => {
        const response = proxy(new NextRequest("http://localhost/product/abc"));

        expect(response.headers.get(REQUEST_ID_HEADER)).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("keeps an incoming request id and forwards it to the app", () => {
        const request = new NextRequest("http://localhost/", { headers: { [REQUEST_ID_HEADER]: "abc-123" } });
        const response = proxy(request);

        expect(response.headers.get(REQUEST_ID_HEADER)).toBe("abc-123");
        // `NextResponse.next({ request: { headers } })` forwards overridden request headers this way.
        expect(response.headers.get(`x-middleware-request-${REQUEST_ID_HEADER}`)).toBe("abc-123");
    });

    it("skips static assets in the matcher", () => {
        const matcher = new RegExp(`^${config.matcher[0]}$`);

        expect(matcher.test("/product/abc")).toBe(true);
        expect(matcher.test("/_next/static/chunk.js")).toBe(false);
        expect(matcher.test("/images/logo.svg")).toBe(false);
    });
});
