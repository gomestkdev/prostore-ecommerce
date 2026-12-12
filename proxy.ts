import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";

const log = logger.child({ module: "http" });

export const REQUEST_ID_HEADER = "x-request-id";

/**
 * Registra cada requisição de página, rota de API e server action, e
 * propaga um identificador de correlação (`x-request-id`) para o restante
 * da aplicação e para a resposta. Não altera o roteamento.
 */
export function proxy(request: NextRequest) {
    const requestId = request.headers.get(REQUEST_ID_HEADER) ?? crypto.randomUUID();

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(REQUEST_ID_HEADER, requestId);

    log.info(
        {
            requestId,
            method: request.method,
            path: request.nextUrl.pathname,
            prefetch: request.headers.has("next-router-prefetch") || undefined,
            serverAction: request.headers.has("next-action") || undefined,
        },
        "Incoming request"
    );

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set(REQUEST_ID_HEADER, requestId);

    return response;
}

export const config = {
    // Ignora arquivos estáticos, otimização de imagens e assets públicos.
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
    ],
};
