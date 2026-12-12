import "server-only";
import NextAuth, { type NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcrypt-ts-edge";
import prisma from "@/db/prisma";
import {
    DEFAULT_USER_NAME,
    DEFAULT_USER_ROLE,
    ROUTES,
    SESSION_MAX_AGE_SECONDS,
} from "@/lib/constants";
import { getLogger, maskEmail } from "@/lib/logger";
import { signInFormSchema } from "@/lib/validator";

const log = getLogger("auth");

/**
 * O client Prisma usa `$extends` (campos `price`/`rating` como string), o que
 * altera sua assinatura de tipos. Os modelos usados pelo adapter (User,
 * Account, Session, VerificationToken) não são afetados pela extensão,
 * por isso a conversão para o tipo esperado é segura.
 */
type PrismaAdapterClient = Parameters<typeof PrismaAdapter>[0];

export const config = {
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
            async authorize(credentials) {
                const parsed = signInFormSchema.safeParse(credentials);

                if (!parsed.success) {
                    log.warn("Sign-in rejected: invalid credentials payload");
                    return null;
                }

                const { email, password } = parsed.data;
                const maskedEmail = maskEmail(email);

                const user = await prisma.user.findUnique({ where: { email } });

                if (!user?.password) {
                    log.warn({ email: maskedEmail }, "Sign-in failed: user not found or has no password");
                    return null;
                }

                const isMatch = await compare(password, user.password);

                if (!isMatch) {
                    log.warn({ userId: user.id }, "Sign-in failed: invalid password");
                    return null;
                }

                log.info({ userId: user.id }, "User authenticated successfully");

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
        async jwt({ token, user, trigger, session }) {
            // `user` só está presente no momento do login.
            if (user) {
                token.role = user.role ?? DEFAULT_USER_ROLE;

                if (user.name === DEFAULT_USER_NAME && user.email && user.id) {
                    const derivedName = user.email.split("@")[0];
                    token.name = derivedName;

                    await prisma.user.update({
                        where: { id: user.id },
                        data: { name: derivedName },
                    });

                    log.info({ userId: user.id }, "Default user name replaced with e-mail prefix");
                }
            }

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
