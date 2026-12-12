import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FormField from "@/components/shared/form/form-field";

describe("FormField", () => {
    it("associates label and input", () => {
        render(<FormField name="email" label="Email" type="email" defaultValue="a@b.com" />);

        const input = screen.getByLabelText("Email");
        expect(input).toHaveAttribute("name", "email");
        expect(input).toHaveAttribute("id", "email");
        expect(input).toHaveValue("a@b.com");
        expect(input).not.toHaveAttribute("aria-invalid");
        expect(input).not.toHaveAttribute("aria-describedby");
    });

    it("marks the field invalid and links the error message", () => {
        render(<FormField name="email" label="Email" errors={["Invalid email address.", "other"]} />);

        const input = screen.getByLabelText("Email");
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Invalid email address.");
        expect(screen.queryByText("other")).not.toBeInTheDocument();
    });

    it("combines description and error in aria-describedby", () => {
        render(<FormField id="pwd" name="password" label="Password" description="Min 6 chars" errors={["Too short."]} />);

        expect(screen.getByLabelText("Password")).toHaveAttribute(
            "aria-describedby",
            "pwd-description pwd-error"
        );
    });
});
