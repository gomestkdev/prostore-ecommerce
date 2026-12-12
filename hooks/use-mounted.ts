"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Whether the component is mounted on the client. Returns `false` on the
 * server and during hydration, preventing markup mismatches in UIs that
 * depend on browser-only state (e.g. the theme).
 */
export function useMounted(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false
    );
}
