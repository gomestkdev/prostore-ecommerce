"use client";

import { useSearchParams } from "next/navigation";
import { getSafeCallbackUrl } from "@/lib/utils";

/**
 * Reads the `callbackUrl` search param of the current URL, accepting only
 * internal application paths. Returns `/` when missing or invalid.
 */
export function useCallbackUrl(): string {
    const searchParams = useSearchParams();
    return getSafeCallbackUrl(searchParams.get("callbackUrl"));
}
