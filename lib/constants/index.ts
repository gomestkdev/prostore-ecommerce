import type { AuthActionState } from "@/types";

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Prostore";
export const APP_DESCRIPTION =
    process.env.NEXT_PUBLIC_APP_DESCRIPTION || "A modern ecommerce store built with Next.js";
export const SERVER_URL =
    process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000";
export const LATEST_PRODUCTS_LIMIT =
    Number(process.env.LATEST_PRODUCTS_LIMIT) || 4;

/** Custo do hash bcrypt (2^n iterações). */
export const BCRYPT_SALT_ROUNDS = 10;

/** Duração da sessão JWT: 30 dias, em segundos. */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** Nome padrão atribuído pelo schema Prisma a usuários criados sem nome. */
export const DEFAULT_USER_NAME = "NO_NAME";
export const DEFAULT_USER_ROLE = "user";

export const initialAuthActionState: AuthActionState = {
    success: false,
    message: "",
};

export const signInDefaultValues = {
    email: "",
    password: "",
};

export const signUpDefaultValues = {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
};
