// @vitest-environment node
import { describe, expect, expectTypeOf, it } from "vitest";
import { Prisma } from "@/lib/generated/prisma/client";
import { serialize, type Serialized } from "@/lib/serialize";

describe("serialize", () => {
    it("converte Date em ISO e Decimal em string, recursivamente", () => {
        const input = {
            price: new Prisma.Decimal("59.90"),
            createdAt: new Date("2026-12-01T10:00:00.000Z"),
            tags: [new Date("2026-01-01T00:00:00.000Z")],
            nested: { rating: new Prisma.Decimal(4.5), label: "x" },
            empty: null,
            count: 3,
        };

        expect(serialize(input)).toEqual({
            price: "59.9",
            createdAt: "2026-12-01T10:00:00.000Z",
            tags: ["2026-01-01T00:00:00.000Z"],
            nested: { rating: "4.5", label: "x" },
            empty: null,
            count: 3,
        });
    });

    it("preserva primitivos", () => {
        expect(serialize("a")).toBe("a");
        expect(serialize(1)).toBe(1);
        expect(serialize(undefined)).toBeUndefined();
    });

    it("produz objeto plano, sem protótipo de classe", () => {
        class Box {
            constructor(public value: number) {}
        }
        const result = serialize(new Box(1));
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    });

    it("tipa o resultado com Date → string", () => {
        expectTypeOf<Serialized<{ at: Date; n: number }>>().toEqualTypeOf<{ at: string; n: number }>();
    });
});
