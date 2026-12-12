import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Skeleton from "@/components/shared/feedback/skeleton";

describe("Skeleton", () => {
    it("renders a decorative pulsing block hidden from assistive technologies", () => {
        render(<Skeleton data-testid="skeleton" />);

        const skeleton = screen.getByTestId("skeleton");
        expect(skeleton).toHaveAttribute("aria-hidden", "true");
        expect(skeleton).toHaveClass("animate-pulse", "bg-muted");
    });

    it("merges custom classes and forwards native div props", () => {
        render(<Skeleton data-testid="skeleton" className="h-8 w-8 rounded-full" id="avatar" />);

        const skeleton = screen.getByTestId("skeleton");
        expect(skeleton).toHaveClass("h-8", "w-8", "rounded-full", "animate-pulse");
        expect(skeleton).toHaveAttribute("id", "avatar");
    });
});
