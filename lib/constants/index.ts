import { publicEnv } from "@/lib/env/public";

/**
 * Constantes da aplicação seguras para servidor e cliente.
 * Valores que dependem de variáveis privadas ficam em `lib/env/server.ts`.
 */

export const APP_NAME = publicEnv.APP_NAME;
export const APP_DESCRIPTION = publicEnv.APP_DESCRIPTION;

/** Custo do hash bcrypt (2^n iterações). */
export const BCRYPT_SALT_ROUNDS = 10;

/** Duração da sessão JWT: 30 dias, em segundos. */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** Nome padrão atribuído pelo schema Prisma a usuários criados sem nome. */
export const DEFAULT_USER_NAME = "NO_NAME";
export const DEFAULT_USER_ROLE = "user";

/** Quantidade de cards de produto carregados com prioridade (acima da dobra). */
export const ABOVE_THE_FOLD_PRODUCTS = 4;

export { ROUTES, productPath } from "@/lib/constants/routes";
