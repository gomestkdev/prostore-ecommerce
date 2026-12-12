// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
    formatCurrency,
    formatDate,
    formatNumberWithDecimal,
    slugify,
    splitPrice,
    toNumber,
} from "@/lib/format";

describe("toNumber", () => {
    it("converte strings numéricas e preserva números", () => {
        expect(toNumber("12.5")).toBe(12.5);
        expect(toNumber(3)).toBe(3);
    });

    it("retorna 0 para valores não finitos", () => {
        expect(toNumber("abc")).toBe(0);
        expect(toNumber(Number.POSITIVE_INFINITY)).toBe(0);
    });
});

describe("formatNumberWithDecimal", () => {
    it.each([
        [10, "10.00"],
        [10.5, "10.50"],
        ["59.99", "59.99"],
        [1.005, "1.00"],
        [2.346, "2.35"],
    ])("%j → %s", (input, expected) => {
        expect(formatNumberWithDecimal(input)).toBe(expected);
    });
});

describe("formatCurrency", () => {
    it("formata em USD com separador de milhar", () => {
        expect(formatCurrency(1234.5)).toBe("$1,234.50");
        expect(formatCurrency("59.99")).toBe("$59.99");
    });

    it("aceita locale e moeda", () => {
        expect(formatCurrency(10, { locale: "pt-BR", currency: "BRL" })).toMatch(/R\$\s?10,00/);
    });
});

describe("splitPrice", () => {
    it("separa parte inteira e centavos", () => {
        expect(splitPrice(19.9)).toEqual({ integer: "19", cents: "90" });
        expect(splitPrice("120")).toEqual({ integer: "120", cents: "00" });
    });
});

describe("formatDate", () => {
    it("formata datas e strings ISO em UTC", () => {
        expect(formatDate("2026-12-12T23:00:00.000Z")).toBe("Dec 12, 2026");
        expect(formatDate(new Date(Date.UTC(2026, 0, 1)))).toBe("Jan 1, 2026");
    });
});

describe("slugify", () => {
    it("gera slugs URL-safe", () => {
        expect(slugify("  Polo Shirt Classic! ")).toBe("polo-shirt-classic");
        expect(slugify("Calção Esportivo Ação")).toBe("calcao-esportivo-acao");
        expect(slugify("--a__b--")).toBe("a-b");
    });
});
