import "server-only";
import NextAuth, { type NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import prisma from "@/db/prisma";
import { DEFAULT_USER_ROLE, ROUTES, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";
import { getLogger } from "@/lib/logger";
import { replaceDefaultUserName, verifyCredentials } from "@/lib/services/user.service";
import { signInFormSchema } from "@/lib/validator";
import type { AuthUser } from "@/types";

/**
 * Auth.js v5 configuration: JWT sessions, Credentials provider and Prisma
 * adapter. Credential checks and user rules are delegated to the user
 * service; this module only wires Auth.js callbacks.
 */

const log = getLogger("auth");

/**
 * The Prisma client uses `$extends` (`price`/`rating` exposed as strings),
 * which changes its type signature. The models used by the adapter (User,
 * Account, Session, VerificationToken) are not affected by the extension,
 * so casting to the expected type is safe.
 */
type PrismaAdapterClient = Parameters<typeof PrismaAdapter>[0];

/**
 * Credentials `authorize` handler. Validates the payload again because it can
 * be reached directly through the Auth.js HTTP endpoints, then delegates the
 * password check to the user service. Returns `null` on any failure.
 */
export async function authorizeCredentials(credentials: unknown): Promise<AuthUser | null> {
    const parsed = signInFormSchema.safeParse(credentials);

    if (!parsed.success) {
        log.warn("Sign-in rejected: invalid credentials payload");
        return null;
    }

    return verifyCredentials(parsed.data);
}

export const config = {
    // Trust the `Host`/`X-Forwarded-*` headers set by the Vercel proxy (or any reverse proxy).
    trustHost: true,
    pages: {
        signIn: ROUTES.signIn,
        error: ROUTES.signIn,
    },
    session: {
        strategy: "jwt",
        maxAge: SESSION_MAX_AGE_SECONDS,
    },
    adapter: PrismaAdapter(prisma as unknown as PrismaAdapterClient),
    providers: [
        CredentialsProvider({
            credentials: {
                email: { type: "email" },
                password: { type: "password" },
            },
            authorize: authorizeCredentials,
        }),
    ],
    callbacks: {
        async jwt({ token, user, trigger, session }) {
            // `user` is only present right after sign-in.
            if (user) {
                token.role = user.role ?? DEFAULT_USER_ROLE;

                const replacedName = await replaceDefaultUserName(user);
                if (replacedName) {
                    token.name = replacedName;
                }
            }

            // Session updates (`useSession().update` / `unstable_update`) may rename the user.
            if (trigger === "update" && typeof session?.user?.name === "string") {
                token.name = session.user.name;
            }

            return token;
        },

        async session({ session, token }) {
            if (token.sub) {
                session.user.id = token.sub;
            }
            session.user.name = token.name;
            session.user.role = token.role ?? DEFAULT_USER_ROLE;

            return session;
        },
    },
    events: {
        async signOut() {
            log.info("Session ended (sign-out)");
        },
    },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(config);
