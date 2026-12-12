// @vitest-environment node
import { describe, expect, expectTypeOf, it } from "vitest";
import { Prisma } from "@/lib/generated/prisma/client";
import { serialize, type Serialized } from "@/lib/serialize";

describe("serialize", () => {
    it("recursively converts Date to ISO and Decimal to string", () => {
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

    it("keeps primitives", () => {
        expect(serialize("a")).toBe("a");
        expect(serialize(1)).toBe(1);
        expect(serialize(undefined)).toBeUndefined();
    });

    it("produces a plain object without a class prototype", () => {
        class Box {
            constructor(public value: number) {}
        }
        const result = serialize(new Box(1));
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    });

    it("types the result with Date → string", () => {
        expectTypeOf<Serialized<{ at: Date; n: number }>>().toEqualTypeOf<{ at: string; n: number }>();
    });
});
