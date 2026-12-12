import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ActionForm from "@/components/shared/form/action-form";
import type { FormFieldConfig } from "@/components/shared/form/types";
import type { ActionState } from "@/types";

type Field = "email" | "password";

const fields: FormFieldConfig<Field>[] = [
    { name: "email", label: "Email", type: "email" },
    { name: "password", label: "Password", type: "password" },
];

describe("ActionForm", () => {
    it("renderiza campos, ocultos, botão e rodapé", () => {
        const { container } = render(
            <ActionForm
                action={vi.fn()}
                fields={fields}
                submitLabel="Sign In"
                hiddenFields={{ callbackUrl: "/cart" }}
                footer={<p>footer</p>}
            />
        );

        expect(screen.getByLabelText("Email")).toBeInTheDocument();
        expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
        expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument();
        expect(screen.getByText("footer")).toBeInTheDocument();
        expect(container.querySelector('input[name="callbackUrl"]')).toHaveValue("/cart");
    });

    it("envia o FormData e exibe erros e valores devolvidos pela action", async () => {
        const action = vi.fn(
            async (_state: ActionState<Field>, formData: FormData): Promise<ActionState<Field>> => ({
                success: false,
                message: "Please correct the highlighted fields.",
                fieldErrors: { email: ["Invalid email address."] },
                values: { email: String(formData.get("email")) },
            })
        );

        render(<ActionForm action={action} fields={fields} submitLabel="Sign In" />);

        fireEvent.change(screen.getByLabelText("Email"), { target: { value: "bad" } });
        fireEvent.submit(screen.getByRole("button", { name: "Sign In" }).closest("form")!);

        expect(await screen.findByRole("alert")).toHaveTextContent("Please correct the highlighted fields.");
        expect(action).toHaveBeenCalledOnce();
        expect(action.mock.calls[0][1].get("email")).toBe("bad");

        const email = screen.getByLabelText("Email");
        expect(email).toHaveAttribute("aria-invalid", "true");
        expect(email).toHaveAccessibleDescription("Invalid email address.");
        await waitFor(() => expect(email).toHaveValue("bad"));
        expect(screen.getByLabelText("Password")).toHaveValue("");
    });
});
