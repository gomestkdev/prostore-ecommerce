import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ButtonLink from "@/components/shared/navigation/button-link";

describe("ButtonLink", () => {
    it("keeps link semantics with button styles", () => {
        render(
            <ButtonLink href="/cart" variant="ghost" className="extra">
                Cart
            </ButtonLink>
        );

        const link = screen.getByRole("link", { name: "Cart" });
        expect(link).toHaveAttribute("href", "/cart");
        expect(link).not.toHaveAttribute("role");
        expect(link).toHaveClass("extra", "inline-flex");
    });
});
