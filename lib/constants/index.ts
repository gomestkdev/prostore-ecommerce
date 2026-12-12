import { publicEnv } from "@/lib/env/public";

/**
 * Application constants, safe for server and client code.
 * Values that depend on private variables live in `lib/env/server.ts`.
 */

export const APP_NAME = publicEnv.APP_NAME;
export const APP_DESCRIPTION = publicEnv.APP_DESCRIPTION;

/** bcrypt hashing cost (2^n rounds). */
export const BCRYPT_SALT_ROUNDS = 10;

/** JWT session lifetime: 30 days, in seconds. */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** Default name assigned by the Prisma schema to users created without a name. */
export const DEFAULT_USER_NAME = "NO_NAME";
export const DEFAULT_USER_ROLE = "user";

/** Number of product cards whose images load eagerly (above the fold). */
export const ABOVE_THE_FOLD_PRODUCTS = 4;

export { ROUTES, productPath } from "@/lib/constants/routes";
