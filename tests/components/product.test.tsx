import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import ProductCard from "@/components/shared/product/product-card";
import ProductList from "@/components/shared/product/product-list";
import ProductPrice from "@/components/shared/product/product-price";
import StockBadge from "@/components/shared/product/stock-badge";
import { buildProduct } from "@/tests/factories";

describe("ProductPrice", () => {
    it("exibe parte inteira e centavos e anuncia o valor completo", () => {
        const { container } = render(<ProductPrice value="59.9" className="custom" />);

        expect(screen.getByText("$59.90")).toHaveClass("sr-only");
        expect(container.firstChild).toHaveClass("custom");
        expect(container.querySelector("[aria-hidden]")).toHaveTextContent("$59.90");
    });
});

describe("StockBadge", () => {
    it("indica disponibilidade", () => {
        const { rerender } = render(<StockBadge stock={3} />);
        expect(screen.getByText("In Stock")).toBeInTheDocument();

        rerender(<StockBadge stock={0} />);
        expect(screen.getByText("Out of Stock")).toBeInTheDocument();
    });
});

describe("ProductCard", () => {
    it("exibe dados e link para a página do produto", () => {
        render(<ProductCard product={buildProduct()} />);

        expect(screen.getByRole("link", { name: "Polo Sporting Stretch Shirt" })).toHaveAttribute(
            "href",
            "/product/polo-sporting-stretch-shirt"
        );
        expect(screen.getByText("Polo")).toBeInTheDocument();
        expect(screen.getByText("4.50 Stars")).toBeInTheDocument();
        expect(screen.getByText("$59.99")).toBeInTheDocument();
    });

    it("indica produto esgotado no lugar do preço", () => {
        render(<ProductCard product={buildProduct({ stock: 0 })} />);

        expect(screen.getByText("Out of stock.")).toBeInTheDocument();
        expect(screen.queryByText("$59.99")).not.toBeInTheDocument();
    });

    it("carrega a imagem com prioridade quando solicitado", () => {
        const { container } = render(<ProductCard product={buildProduct()} priority />);
        expect(container.querySelector("img")).toHaveAttribute("loading", "eager");
    });
});

describe("ProductList", () => {
    const products = Array.from({ length: 6 }, (_, index) =>
        buildProduct({ id: `id-${index}`, slug: `p-${index}`, name: `Product ${index}` })
    );

    it("renderiza título e respeita o limite", () => {
        render(<ProductList data={products} title="Newest Arrivals" limit={3} />);

        const section = screen.getByRole("region", { name: "Newest Arrivals" });
        expect(within(section).getByRole("heading", { name: "Newest Arrivals" })).toBeInTheDocument();
        expect(within(section).getAllByRole("link", { name: /Product \d/ })).toHaveLength(3);
    });

    it("exibe estado vazio", () => {
        render(<ProductList data={[]} emptyMessage="Nothing here." />);
        expect(screen.getByText("Nothing here.")).toBeInTheDocument();
    });
});
