import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ProductImages from "@/components/shared/product/product-images";
import { ProductDetailsSkeleton, ProductListSkeleton } from "@/components/shared/product/product-skeletons";

const images = ["/images/sample-products/p1-1.jpg", "/images/sample-products/p1-2.jpg"];

describe("ProductImages", () => {
    it("renders nothing without images", () => {
        const { container } = render(<ProductImages images={[]} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("switches the main image when a thumbnail is selected", () => {
        render(<ProductImages images={images} alt="Polo shirt" />);

        const main = screen.getByAltText("Polo shirt");
        const [first, second] = screen.getAllByRole("button");

        expect(first).toHaveAttribute("aria-pressed", "true");
        expect(main.getAttribute("src")).toContain(encodeURIComponent(images[0]));

        fireEvent.click(second);

        expect(second).toHaveAttribute("aria-pressed", "true");
        expect(first).toHaveAttribute("aria-pressed", "false");
        expect(screen.getByAltText("Polo shirt").getAttribute("src")).toContain(encodeURIComponent(images[1]));
    });
});

describe("product skeletons", () => {
    it("announce loading through a status region", () => {
        render(<ProductListSkeleton count={2} />);
        expect(screen.getByRole("status")).toHaveTextContent("Loading products...");
    });

    it("render the details placeholder", () => {
        render(<ProductDetailsSkeleton />);
        expect(screen.getByRole("status")).toHaveTextContent("Loading product...");
    });
});
