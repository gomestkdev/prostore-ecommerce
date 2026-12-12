import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import FormMessage from "@/components/shared/form/form-message";

describe("FormMessage", () => {
    it("não renderiza sem mensagem", () => {
        const { container } = render(<FormMessage state={{ success: false, message: "" }} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("exibe erro como alerta", () => {
        render(<FormMessage state={{ success: false, message: "Invalid email or password." }} />);
        expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password.");
    });

    it("oculta sucesso por padrão e exibe com showSuccess", () => {
        const state = { success: true, message: "Saved." };
        const { rerender, container } = render(<FormMessage state={state} />);
        expect(container).toBeEmptyDOMElement();

        rerender(<FormMessage state={state} showSuccess />);
        expect(screen.getByRole("status")).toHaveTextContent("Saved.");
    });
});
