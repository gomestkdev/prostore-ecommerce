/** Internal application routes: single source of truth for links and redirects. */
export const ROUTES = {
    home: "/",
    signIn: "/sign-in",
    signUp: "/sign-up",
    cart: "/cart",
} as const;

/** Path of a product details page (slug is URL-encoded). */
export function productPath(slug: string): string {
    return `/product/${encodeURIComponent(slug)}`;
}
