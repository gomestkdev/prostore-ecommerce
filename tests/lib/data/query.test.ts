// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, runQuery, toPagination } from "@/lib/data/query";

describe("toPagination", () => {
    it("uses defaults", () => {
        expect(toPagination()).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE, skip: 0, take: DEFAULT_PAGE_SIZE });
    });

    it("computes skip/take", () => {
        expect(toPagination({ page: 3, pageSize: 10 })).toEqual({ page: 3, pageSize: 10, skip: 20, take: 10 });
    });

    it("normalizes out-of-range values", () => {
        expect(toPagination({ page: -2, pageSize: 1000 })).toMatchObject({ page: 1, pageSize: MAX_PAGE_SIZE });
        expect(toPagination({ page: Number.NaN, pageSize: 0 })).toMatchObject({ page: 1, pageSize: 1 });
        expect(toPagination({ page: 2.7, pageSize: Number.NaN })).toMatchObject({
            page: 2,
            pageSize: DEFAULT_PAGE_SIZE,
        });
    });
});

describe("runQuery", () => {
    it("passes results and failures through", async () => {
        await expect(runQuery("ok", async () => "value")).resolves.toBe("value");
        await expect(
            runQuery("fail", async () => {
                throw new Error("db down");
            })
        ).rejects.toThrow("db down");
    });
});
