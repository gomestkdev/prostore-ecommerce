import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import EmptyState from "@/components/shared/feedback/empty-state";
import ErrorState, { getErrorDigest } from "@/components/shared/feedback/error-state";
import LoadingState from "@/components/shared/feedback/loading-state";

describe("EmptyState", () => {
    it("renders title, description and action", () => {
        render(<EmptyState title="No products" description="Try again later" action={<button>Reload</button>} />);

        expect(screen.getByText("No products")).toBeInTheDocument();
        expect(screen.getByText("Try again later")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
    });
});

describe("LoadingState", () => {
    it("exposes an accessible status region", () => {
        render(<LoadingState label="Loading products..." />);

        const status = screen.getByRole("status");
        expect(status).toHaveAttribute("aria-busy", "true");
        expect(status).toHaveTextContent("Loading products...");
    });
});

describe("ErrorState", () => {
    it("shows a generic message and the digest, and allows retrying", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const retry = vi.fn();
        const error = Object.assign(new Error("secret internal detail"), { digest: "abc123" });

        render(<ErrorState error={error} retry={retry} />);

        expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
        expect(screen.getByText("Reference: abc123")).toBeInTheDocument();
        expect(screen.queryByText(/secret internal detail/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(retry).toHaveBeenCalledOnce();
    });
});

describe("getErrorDigest", () => {
    it("extracts the digest only when it is a string", () => {
        expect(getErrorDigest({ digest: "x" })).toBe("x");
        expect(getErrorDigest({ digest: 1 })).toBeUndefined();
        expect(getErrorDigest("boom")).toBeUndefined();
        expect(getErrorDigest(null)).toBeUndefined();
    });
});
