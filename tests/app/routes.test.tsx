import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { buildProduct } from "@/tests/factories";

const mocks = vi.hoisted(() => ({
    getLatestProducts: vi.fn(),
    getProductBySlug: vi.fn(),
    notFound: vi.fn(() => {
        throw new Error("NOT_FOUND");
    }),
    handlers: { GET: vi.fn(), POST: vi.fn() },
}));

// Route files are tested as plain functions; data, session and framework APIs are replaced with doubles.
vi.mock("@/lib/data/product.queries", () => ({
    getLatestProducts: mocks.getLatestProducts,
    getProductBySlug: mocks.getProductBySlug,
}));
vi.mock("@/auth", () => ({ auth: vi.fn(), handlers: mocks.handlers }));
vi.mock("@/lib/actions/user.actions", () => ({
    signInWithCredentials: vi.fn(),
    signUpUser: vi.fn(),
    signOutUser: vi.fn(),
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound, redirect: vi.fn() }));
vi.mock("next/font/google", () => ({ Inter: () => ({ className: "font-inter" }) }));
vi.mock("@/components/shared/header", () => ({ default: () => <header>header</header> }));
vi.mock("@/components/shared/footer", () => ({ default: () => <footer>footer</footer> }));

import AuthLayout from "@/app/(auth)/layout";
import SignInPage from "@/app/(auth)/sign-in/page";
import SignUpPage from "@/app/(auth)/sign-up/page";
import StoreLayout from "@/app/(root)/layout";
import Homepage from "@/app/(root)/page";
import ProductNotFound from "@/app/(root)/product/[slug]/not-found";
import ProductDetailsPage, { generateMetadata } from "@/app/(root)/product/[slug]/page";
import { GET, POST } from "@/app/api/auth/[...nextauth]/route";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";
import { metadata as rootMetadata } from "@/app/layout";
import LoadingPage from "@/app/loading";
import NotFoundPage from "@/app/not-found";
import { signInWithCredentials, signUpUser } from "@/lib/actions/user.actions";
import { APP_NAME } from "@/lib/constants";
import { SIGN_IN_FORM_FIELDS, SIGN_UP_FORM_FIELDS } from "@/lib/constants/auth-forms";

type AnyProps = Record<string, unknown> & { children?: ReactNode };

/**
 * Resolves the async Server Component rendered as the only child of a
 * `<Suspense>` boundary, so its output can be rendered by Testing Library.
 */
async function resolveSuspenseChild(boundary: ReactElement<AnyProps>): Promise<ReactElement> {
    const child = boundary.props.children;
    if (!isValidElement<AnyProps>(child) || typeof child.type !== "function") {
        throw new Error("Expected a component element inside Suspense");
    }
    const component = child.type as (props: AnyProps) => Promise<ReactElement>;
    return component(child.props);
}

const productParams = (slug: string) => Promise.resolve({ slug });

beforeEach(() => {
    mocks.getLatestProducts.mockReset();
    mocks.getProductBySlug.mockReset();
    mocks.notFound.mockClear();
});

describe("root layout", () => {
    it("exposes the title template and an absolute metadata base", () => {
        expect(rootMetadata.title).toEqual({ template: `%s | ${APP_NAME}`, default: APP_NAME });
        expect(rootMetadata.metadataBase).toBeInstanceOf(URL);
    });
});

describe("group layouts", () => {
    it("centers the authentication pages", () => {
        render(
            <AuthLayout>
                <p>auth content</p>
            </AuthLayout>
        );

        expect(screen.getByText("auth content").parentElement).toHaveClass("flex-center", "min-h-screen");
    });

    it("wraps store pages with header, main region and footer", () => {
        render(
            <StoreLayout>
                <p>store content</p>
            </StoreLayout>
        );

        expect(screen.getByRole("banner")).toBeInTheDocument();
        expect(screen.getByRole("main")).toContainElement(screen.getByText("store content"));
        expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    });
});

describe("home page", () => {
    it("streams the newest products inside a Suspense boundary", async () => {
        mocks.getLatestProducts.mockResolvedValue([buildProduct()]);

        render(await resolveSuspenseChild(Homepage()));

        expect(screen.getByRole("heading", { name: "Newest Arrivals" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: buildProduct().name })).toBeInTheDocument();
    });
});

describe("product details page", () => {
    it("builds metadata from the product", async () => {
        const product = buildProduct();
        mocks.getProductBySlug.mockResolvedValue(product);

        const metadata = await generateMetadata({ params: productParams(product.slug) });

        expect(mocks.getProductBySlug).toHaveBeenCalledWith(product.slug);
        expect(metadata).toMatchObject({
            title: product.name,
            description: product.description,
            openGraph: { images: [product.images[0]] },
        });
    });

    it("returns a not-found title for unknown slugs", async () => {
        mocks.getProductBySlug.mockResolvedValue(null);

        await expect(generateMetadata({ params: productParams("missing") })).resolves.toEqual({
            title: "Product not found",
        });
    });

    it("renders details and the add-to-cart action for products in stock", async () => {
        const product = buildProduct({ stock: 3 });
        mocks.getProductBySlug.mockResolvedValue(product);

        render(await resolveSuspenseChild(ProductDetailsPage({ params: productParams(product.slug) })));

        expect(screen.getByRole("heading", { level: 1, name: product.name })).toBeInTheDocument();
        expect(screen.getByText("In Stock")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Add to Cart" })).toBeInTheDocument();
    });

    it("hides the add-to-cart action when the product is out of stock", async () => {
        mocks.getProductBySlug.mockResolvedValue(buildProduct({ stock: 0 }));

        render(await resolveSuspenseChild(ProductDetailsPage({ params: productParams("p") })));

        expect(screen.getByText("Out of Stock")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
    });

    it("triggers notFound() for unknown slugs", async () => {
        mocks.getProductBySlug.mockResolvedValue(null);

        await expect(
            resolveSuspenseChild(ProductDetailsPage({ params: productParams("missing") }))
        ).rejects.toThrow("NOT_FOUND");
        expect(mocks.notFound).toHaveBeenCalledOnce();
    });
});

describe("authentication pages", () => {
    const searchParams = Promise.resolve({});

    it.each([
        { name: "sign-in", page: SignInPage, title: "Sign In", action: signInWithCredentials, fields: SIGN_IN_FORM_FIELDS },
        { name: "sign-up", page: SignUpPage, title: "Create Account", action: signUpUser, fields: SIGN_UP_FORM_FIELDS },
    ])("composes the $name page from AuthPage and AuthForm", ({ page, title, action, fields }) => {
        const element = page({ searchParams }) as ReactElement<AnyProps>;
        const form = element.props.children as ReactElement<AnyProps>;

        expect(element.props).toMatchObject({ title, searchParams });
        expect(form.props).toMatchObject({ action, fields });
    });
});

describe("Auth.js route handler", () => {
    it("re-exports the Auth.js GET and POST handlers", () => {
        expect(GET).toBe(mocks.handlers.GET);
        expect(POST).toBe(mocks.handlers.POST);
    });
});

describe("feedback routes", () => {
    it("renders the global 404 with a link back home", () => {
        render(<NotFoundPage />);

        expect(screen.getByRole("heading", { name: "Not Found" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Back To Home" })).toHaveAttribute("href", "/");
    });

    it("renders the product 404 with a link back to the catalog", () => {
        render(<ProductNotFound />);

        expect(screen.getByText("Product not found")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Back to products" })).toHaveAttribute("href", "/");
    });

    it("renders an accessible loading region with a decorative spinner", () => {
        const { container } = render(<LoadingPage />);

        expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
        expect(container.querySelector("img")).toHaveAttribute("alt", "");
    });

    it("renders the route error boundary with digest and retry", () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        const retry = vi.fn();

        render(<ErrorPage error={Object.assign(new Error("boom"), { digest: "abc123" })} retry={retry} />);
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));

        expect(screen.getByRole("alert")).toHaveTextContent("Reference: abc123");
        expect(screen.queryByText("boom")).not.toBeInTheDocument();
        expect(retry).toHaveBeenCalledOnce();
    });

    it("renders the global error boundary as a full HTML document", () => {
        const markup = renderToStaticMarkup(<GlobalError error={new Error("boom")} retry={() => undefined} />);

        expect(markup).toMatch(/^<html lang="en">/);
        expect(markup).toContain("Something went wrong");
        expect(markup).not.toContain("boom");
    });
});
