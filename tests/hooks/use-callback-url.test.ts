import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const { searchParams } = vi.hoisted(() => ({ searchParams: { current: new URLSearchParams() } }));

vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams.current }));

import { useCallbackUrl } from "@/hooks/use-callback-url";

describe("useCallbackUrl", () => {
    it.each([
        ["", "/"],
        ["callbackUrl=%2Fproduct%2Fabc", "/product/abc"],
        ["callbackUrl=https%3A%2F%2Fevil.example", "/"],
        ["callbackUrl=%2F%2Fevil.example", "/"],
    ])("query %j → %s", (query, expected) => {
        searchParams.current = new URLSearchParams(query);
        const { result } = renderHook(() => useCallbackUrl());
        expect(result.current).toBe(expected);
    });
});
