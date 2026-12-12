"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Indica se o componente já está montado no cliente. Retorna `false` no
 * servidor e durante a hidratação, evitando divergência de markup em UIs
 * que dependem de estado exclusivo do navegador (ex.: tema).
 */
export function useMounted(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false
    );
}
