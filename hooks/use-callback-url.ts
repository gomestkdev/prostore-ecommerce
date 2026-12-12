"use client";

import { useSearchParams } from "next/navigation";
import { getSafeCallbackUrl } from "@/lib/utils";

/**
 * Lê o parâmetro `callbackUrl` da URL atual, aceitando apenas caminhos
 * internos da aplicação. Retorna `/` quando ausente ou inválido.
 */
export function useCallbackUrl(): string {
    const searchParams = useSearchParams();
    return getSafeCallbackUrl(searchParams.get("callbackUrl"));
}
