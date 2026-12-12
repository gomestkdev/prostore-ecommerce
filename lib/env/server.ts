import "server-only";
import { parseServerEnv, resolveServerUrl, type ServerEnv } from "@/lib/env/schema";

/**
 * Variáveis de ambiente do servidor, validadas uma única vez no carregamento
 * do módulo. Uma configuração inválida interrompe a inicialização com uma
 * mensagem que lista as variáveis problemáticas (sem exibir seus valores).
 */
export const env: ServerEnv = parseServerEnv(process.env);

/**
 * URL pública da aplicação (base de metadados e links absolutos). Resolvida
 * apenas no servidor, onde as variáveis de sistema da Vercel estão disponíveis.
 */
export const SERVER_URL: string = resolveServerUrl(process.env);
