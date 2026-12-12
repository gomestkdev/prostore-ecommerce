import type { ReactNode } from "react";

/** Centered layout for the authentication pages. */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <div className="flex-center min-h-screen w-full">
            {children}
        </div>
    );
}
