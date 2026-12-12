// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Logger } from "pino";
import { getLogger, logger, maskEmail, measure } from "@/lib/logger";

describe("maskEmail", () => {
    it.each([
        ["joao.silva@exemplo.com", "jo***@exemplo.com"],
        ["a@b.com", "a***@b.com"],
        ["invalid", "***"],
        [null, "[unknown]"],
        [undefined, "[unknown]"],
        ["", "[unknown]"],
    ])("%j → %s", (input, expected) => {
        expect(maskEmail(input)).toBe(expected);
    });
});

describe("logger", () => {
    it("usa o nível configurado no ambiente de testes", () => {
        expect(logger.level).toBe("fatal");
    });

    it("cria logger filho com o campo module", () => {
        expect(getLogger("orders").bindings()).toMatchObject({ module: "orders" });
    });
});

describe("measure", () => {
    function fakeLogger() {
        return { debug: vi.fn(), error: vi.fn() };
    }

    it("retorna o resultado e registra a duração", async () => {
        const log = fakeLogger();
        await expect(measure(log as unknown as Logger, "op", async () => 42, { id: 1 })).resolves.toBe(42);

        expect(log.debug).toHaveBeenCalledWith(
            expect.objectContaining({ id: 1, operation: "op", durationMs: expect.any(Number) }),
            "op completed"
        );
    });

    it("registra e relança falhas", async () => {
        const log = fakeLogger();
        const error = new Error("boom");

        await expect(
            measure(log as unknown as Logger, "op", async () => {
                throw error;
            })
        ).rejects.toBe(error);
        expect(log.error).toHaveBeenCalledWith(expect.objectContaining({ err: error }), "op failed");
    });
});
