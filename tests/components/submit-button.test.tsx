import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { formStatus } = vi.hoisted(() => ({ formStatus: { pending: false } }));

vi.mock("react-dom", async (importOriginal) => ({
    ...(await importOriginal<typeof import("react-dom")>()),
    useFormStatus: () => formStatus,
}));

import SubmitButton from "@/components/shared/form/submit-button";

describe("SubmitButton", () => {
    it("renders an enabled submit button", () => {
        formStatus.pending = false;
        render(<SubmitButton pendingLabel="Saving...">Save</SubmitButton>);

        const button = screen.getByRole("button", { name: "Save" });
        expect(button).toHaveAttribute("type", "submit");
        expect(button).toBeEnabled();
        expect(button).not.toHaveAttribute("aria-busy");
    });

    it("disables itself and swaps the label while submitting", () => {
        formStatus.pending = true;
        render(<SubmitButton pendingLabel="Saving...">Save</SubmitButton>);

        const button = screen.getByRole("button", { name: "Saving..." });
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute("aria-busy", "true");
    });

    it("keeps the label when there is no pendingLabel", () => {
        formStatus.pending = true;
        render(<SubmitButton>Save</SubmitButton>);
        expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });
});
