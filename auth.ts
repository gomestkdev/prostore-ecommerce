import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compareSync } from "bcrypt-ts-edge";
import prisma from "@/db/prisma";
import { logger } from "@/lib/logger";

const log = logger.child({ module: "auth" });

export const config = {
    pages: {
        signIn: "/sign-in",
        error: "/sign-in",
    },
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60,
    },
    adapter: PrismaAdapter(prisma as never) as Adapter,
    providers: [
        CredentialsProvider({
            credentials: {
                email: { type: "email" },
                password: { type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    log.warn("Missing credentials during sign-in attempt");
                    return null;
                }

                const email = String(credentials.email).trim().toLowerCase();
                const password = String(credentials.password);

                const user = await prisma.user.findUnique({
                    where: { email },
                });

                if (!user?.password) {
                    log.warn({ email }, "Sign-in failed: user not found or has no password");
                    return null;
                }

                const isMatch = compareSync(password, user.password);

                if (!isMatch) {
                    log.warn({ email }, "Sign-in failed: invalid password");
                    return null;
                }

                log.info({ userId: user.id, email }, "User authenticated successfully");

                return {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                };
            },
        }),
    ],
    callbacks: {
        async session({ session, user, trigger, token }) {
            if (token.sub) {
                session.user.id = token.sub;
            }

            if (trigger === "update" && user?.name) {
                session.user.name = user.name;
            }

            return session;
        },
    },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(config);
