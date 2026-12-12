import "server-only";
import { parseServerEnv, resolveServerUrl, type ServerEnv } from "@/lib/env/schema";

/**
 * Server environment variables, validated once when the module loads. An
 * invalid configuration aborts startup with a message listing the offending
 * variables (without printing their values).
 */
export const env: ServerEnv = parseServerEnv(process.env);

/**
 * Public application URL (metadata base and absolute links). Resolved on the
 * server only, where Vercel system variables are available.
 */
export const SERVER_URL: string = resolveServerUrl(process.env);
