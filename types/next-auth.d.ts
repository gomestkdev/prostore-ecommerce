import type { DefaultSession } from "next-auth";

/**
 * Extensão dos tipos do Auth.js com os campos próprios da aplicação.
 */
declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            role: string;
        } & DefaultSession["user"];
    }

    interface User {
        role?: string;
    }
}

// O tipo JWT é definido em @auth/core (reexportado por next-auth/jwt).
declare module "@auth/core/jwt" {
    interface JWT {
        role?: string;
    }
}
