import type { DefaultSession } from "next-auth";

/**
 * Auth.js type augmentation with application-specific fields.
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

// The JWT type is declared in @auth/core (re-exported by next-auth/jwt).
declare module "@auth/core/jwt" {
    interface JWT {
        role?: string;
    }
}
