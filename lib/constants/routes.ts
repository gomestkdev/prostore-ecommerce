/** Rotas internas da aplicação: fonte única para links e redirecionamentos. */
export const ROUTES = {
    home: "/",
    signIn: "/sign-in",
    signUp: "/sign-up",
    cart: "/cart",
} as const;

/** Caminho da página de detalhes de um produto. */
export function productPath(slug: string): string {
    return `/product/${encodeURIComponent(slug)}`;
}
