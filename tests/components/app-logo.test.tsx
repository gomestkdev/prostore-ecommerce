import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AppLogo from "@/components/shared/brand/app-logo";
import ProductGrid from "@/components/shared/product/product-grid";
import { APP_NAME } from "@/lib/constants";

describe("AppLogo", () => {
    it("renders the logo with a descriptive alt and eager loading by default", () => {
        render(<AppLogo size={80} />);

        const logo = screen.getByRole("img", { name: `${APP_NAME} Logo` });
        expect(logo).toHaveAttribute("width", "80");
        expect(logo).toHaveAttribute("height", "80");
        expect(logo).toHaveAttribute("loading", "eager");
        expect(logo).toHaveAttribute("fetchpriority", "high");
    });

    it("loads lazily without high priority when priority is false", () => {
        render(<AppLogo priority={false} />);

        const logo = screen.getByRole("img", { name: `${APP_NAME} Logo` });
        expect(logo).toHaveAttribute("loading", "lazy");
        expect(logo).not.toHaveAttribute("fetchpriority");
    });
});

describe("ProductGrid", () => {
    it("renders the children inside the responsive grid and merges classes", () => {
        render(
            <ProductGrid className="mt-2">
                <p>item</p>
            </ProductGrid>
        );

        const grid = screen.getByText("item").parentElement;
        expect(grid).toHaveClass("grid", "lg:grid-cols-4", "mt-2");
    });
});
