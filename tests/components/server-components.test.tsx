import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    redirect: vi.fn((path: string) => {
        throw new Error(`REDIRECT:${path}`);
    }),
}));

// Async Server Components are invoked as functions; request-bound APIs are mocked.
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/actions/user.actions", () => ({ signOutUser: vi.fn() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => undefined) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import AuthCard from "@/components/shared/auth/auth-card";
import RedirectIfAuthenticated from "@/components/shared/auth/redirect-if-authenticated";
import Footer from "@/components/shared/footer";
import UserButton, { UserButtonFallback } from "@/components/shared/header/user-button";
import { APP_NAME } from "@/lib/constants";

const session = { user: { id: "u1", name: "jane", email: "jane@example.com", role: "user" }, expires: "2099-01-01" };

beforeEach(() => {
    mocks.auth.mockReset();
    mocks.redirect.mockClear();
});

describe("RedirectIfAuthenticated", () => {
    it("renders the children for visitors", async () => {
        mocks.auth.mockResolvedValue(null);

        const element = await RedirectIfAuthenticated({
            searchParams: Promise.resolve({}),
            children: <p>form</p>,
        });
        render(<>{element}</>);

        expect(screen.getByText("form")).toBeInTheDocument();
        expect(mocks.redirect).not.toHaveBeenCalled();
    });

    it("redirects authenticated users to an internal callbackUrl only", async () => {
        mocks.auth.mockResolvedValue(session);

        await expect(
            RedirectIfAuthenticated({ searchParams: Promise.resolve({ callbackUrl: "/cart" }), children: null })
        ).rejects.toThrow("REDIRECT:/cart");
        await expect(
            RedirectIfAuthenticated({
                searchParams: Promise.resolve({ callbackUrl: "https://evil.example" }),
                children: null,
            })
        ).rejects.toThrow("REDIRECT:/");
    });
});

describe("UserButton", () => {
    it("shows the sign-in link for visitors", async () => {
        mocks.auth.mockResolvedValue(null);

        render(await UserButton());

        expect(screen.getByRole("link", { name: /Sign In/ })).toHaveAttribute("href", "/sign-in");
    });

    it("shows the user initial for authenticated users", async () => {
        mocks.auth.mockResolvedValue(session);

        render(await UserButton());

        expect(screen.getByRole("button", { name: "Open user menu" })).toHaveTextContent("J");
    });
});

describe("UserButtonFallback", () => {
    it("renders a decorative placeholder hidden from assistive technologies", () => {
        const { container } = render(<UserButtonFallback />);

        expect(container.firstChild).toHaveAttribute("aria-hidden");
        expect(container.firstChild).toHaveClass("animate-pulse", "rounded-full");
    });
});

describe("AuthCard", () => {
    it("renders logo link, title, description and content", () => {
        render(
            <AuthCard title="Sign In" description="Sign in to your account">
                <p>form</p>
            </AuthCard>
        );

        expect(screen.getByRole("link", { name: `${APP_NAME} home` })).toHaveAttribute("href", "/");
        expect(screen.getByText("Sign In")).toBeInTheDocument();
        expect(screen.getByText("Sign in to your account")).toBeInTheDocument();
        expect(screen.getByText("form")).toBeInTheDocument();
    });
});

describe("Footer", () => {
    it("shows the current year and the app name", async () => {
        render(await Footer());

        expect(screen.getByRole("contentinfo")).toHaveTextContent(
            `${new Date().getFullYear()} | ${APP_NAME}. All rights reserved.`
        );
    });
});
