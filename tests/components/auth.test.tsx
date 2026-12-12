import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { searchParams } = vi.hoisted(() => ({ searchParams: { current: new URLSearchParams() } }));

vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams.current }));

import AuthFooterLink from "@/components/shared/auth/auth-footer-link";
import AuthForm from "@/components/shared/auth/auth-form";
import { SIGN_IN_FORM_FIELDS, SIGN_UP_FORM_FIELDS } from "@/lib/constants/auth-forms";

describe("AuthForm", () => {
    it("injects the validated callbackUrl as a hidden field", () => {
        searchParams.current = new URLSearchParams("callbackUrl=%2Fcart");
        const { container } = render(
            <AuthForm action={vi.fn()} fields={SIGN_IN_FORM_FIELDS} submitLabel="Sign In" />
        );

        expect(container.querySelector('input[name="callbackUrl"]')).toHaveValue("/cart");
        expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "email");
        expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
    });

    it("replaces external callback URLs with the home page", () => {
        searchParams.current = new URLSearchParams("callbackUrl=https%3A%2F%2Fevil.example");
        const { container } = render(
            <AuthForm action={vi.fn()} fields={SIGN_UP_FORM_FIELDS} submitLabel="Sign Up" />
        );

        expect(container.querySelector('input[name="callbackUrl"]')).toHaveValue("/");
        expect(screen.getByLabelText("Confirm password")).toHaveAttribute("type", "password");
    });
});

describe("AuthFooterLink", () => {
    it("renders the prompt and the link", () => {
        render(<AuthFooterLink prompt="Don't have an account?" href="/sign-up" label="Sign Up" />);

        expect(screen.getByText(/Don't have an account\?/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/sign-up");
    });
});
