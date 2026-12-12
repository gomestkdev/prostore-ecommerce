import { parsePublicEnv, type PublicEnv } from "@/lib/env/schema";

/**
 * Public variables, safe for Server and Client Components.
 * `process.env.NEXT_PUBLIC_*` references must be literal so Next.js can
 * inline them into the client bundle.
 */
export const publicEnv: PublicEnv = parsePublicEnv({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_DESCRIPTION: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
});
