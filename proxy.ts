import { NextResponse, type NextRequest } from "next/server";
import { getLogger } from "@/lib/logger";

const log = getLogger("http");

export const REQUEST_ID_HEADER = "x-request-id";

/**
 * Logs every page, API route and server action request and propagates a
 * correlation id (`x-request-id`) to the rest of the app and to the
 * response. Routing is not changed. Runs in the Node.js runtime (Next.js 16).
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
    // Skip static files, image optimization and public assets.
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
    ],
};
