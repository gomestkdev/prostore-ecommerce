import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FormMessage from "@/components/shared/form/form-message";

describe("FormMessage", () => {
    it("renders nothing without a message", () => {
        const { container } = render(<FormMessage state={{ success: false, message: "" }} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("shows errors as an alert", () => {
        render(<FormMessage state={{ success: false, message: "Invalid email or password." }} />);
        expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password.");
    });

    it("hides success by default and shows it with showSuccess", () => {
        const state = { success: true, message: "Saved." };
        const { rerender, container } = render(<FormMessage state={state} />);
        expect(container).toBeEmptyDOMElement();

        rerender(<FormMessage state={state} showSuccess />);
        expect(screen.getByRole("status")).toHaveTextContent("Saved.");
    });
});
