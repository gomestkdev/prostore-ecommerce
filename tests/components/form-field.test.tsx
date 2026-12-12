import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FormField from "@/components/shared/form/form-field";

describe("FormField", () => {
    it("associa rótulo e input", () => {
        render(<FormField name="email" label="Email" type="email" defaultValue="a@b.com" />);

        const input = screen.getByLabelText("Email");
        expect(input).toHaveAttribute("name", "email");
        expect(input).toHaveAttribute("id", "email");
        expect(input).toHaveValue("a@b.com");
        expect(input).not.toHaveAttribute("aria-invalid");
        expect(input).not.toHaveAttribute("aria-describedby");
    });

    it("marca o campo inválido e vincula a mensagem de erro", () => {
        render(<FormField name="email" label="Email" errors={["Invalid email address.", "other"]} />);

        const input = screen.getByLabelText("Email");
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Invalid email address.");
        expect(screen.queryByText("other")).not.toBeInTheDocument();
    });

    it("combina descrição e erro em aria-describedby", () => {
        render(<FormField id="pwd" name="password" label="Password" description="Min 6 chars" errors={["Too short."]} />);

        expect(screen.getByLabelText("Password")).toHaveAttribute(
            "aria-describedby",
            "pwd-description pwd-error"
        );
    });
});
