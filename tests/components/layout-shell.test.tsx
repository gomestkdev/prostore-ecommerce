import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// Session-bound Server Components are replaced with static doubles; layout composition is under test.
vi.mock("@/components/shared/header/user-button", () => ({
    default: () => <a href="/sign-in">Sign In</a>,
    UserButtonFallback: () => <div data-testid="user-fallback" />,
}));
vi.mock("@/components/shared/header/mode-toggle", () => ({
    default: () => <button type="button">Change theme</button>,
}));
vi.mock("@/components/shared/auth/redirect-if-authenticated", () => ({
    default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import AuthPage from "@/components/shared/auth/auth-page";
import Header from "@/components/shared/header";
import Menu from "@/components/shared/header/menu";
import { APP_NAME } from "@/lib/constants";

describe("Header", () => {
    it("links the logo and app name to the home page", () => {
        render(<Header />);

        const banner = screen.getByRole("banner");
        expect(banner).toBeInTheDocument();
        expect(screen.getByRole("img", { name: `${APP_NAME} Logo` }).closest("a")).toHaveAttribute("href", "/");
        expect(screen.getByText(APP_NAME)).toBeInTheDocument();
    });
});

describe("Menu", () => {
    it("renders the desktop navigation with cart, theme toggle and user entry", () => {
        render(<Menu />);

        const desktop = screen.getByRole("navigation", { name: "Main" });
        expect(desktop).toHaveTextContent("Cart");
        expect(desktop.querySelector('a[href="/cart"]')).not.toBeNull();
        expect(desktop.querySelector('a[href="/sign-in"]')).not.toBeNull();
        expect(screen.getAllByRole("button", { name: "Change theme" }).length).toBeGreaterThan(0);
    });

    it("exposes an accessible trigger for the mobile sheet", () => {
        render(<Menu />);

        expect(screen.getByRole("navigation", { name: "Main (mobile)" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
    });
});

describe("AuthPage", () => {
    it("renders the card with title, description and the form", () => {
        render(
            <AuthPage title="Sign In" description="Sign in to your account" searchParams={Promise.resolve({})}>
                <form aria-label="credentials" />
            </AuthPage>
        );

        expect(screen.getByText("Sign In")).toBeInTheDocument();
        expect(screen.getByText("Sign in to your account")).toBeInTheDocument();
        expect(screen.getByRole("form", { name: "credentials" })).toBeInTheDocument();
    });
});
