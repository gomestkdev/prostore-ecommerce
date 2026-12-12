import { parsePublicEnv, type PublicEnv } from "@/lib/env/schema";

/**
 * Variáveis públicas, seguras para Server e Client Components.
 * As referências a `process.env.NEXT_PUBLIC_*` precisam ser literais para
 * que o Next.js consiga incorporá-las ao bundle do cliente.
 */
export const publicEnv: PublicEnv = parsePublicEnv({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_DESCRIPTION: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
});
