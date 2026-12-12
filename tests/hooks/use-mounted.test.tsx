import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useMounted } from "@/hooks/use-mounted";

function Probe() {
    return <span>{useMounted() ? "client" : "server"}</span>;
}

describe("useMounted", () => {
    it("é true após montar no cliente", () => {
        const { result } = renderHook(() => useMounted());
        expect(result.current).toBe(true);
    });

    it("é false na renderização do servidor", () => {
        expect(renderToString(<Probe />)).toContain("server");
    });
});
