import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useMounted } from "@/hooks/use-mounted";

function Probe() {
    return <span>{useMounted() ? "client" : "server"}</span>;
}

describe("useMounted", () => {
    it("is true after mounting on the client", () => {
        const { result } = renderHook(() => useMounted());
        expect(result.current).toBe(true);
    });

    it("is false during server rendering", () => {
        expect(renderToString(<Probe />)).toContain("server");
    });
});
