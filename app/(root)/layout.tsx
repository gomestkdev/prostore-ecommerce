import type { ReactNode } from "react";
import Header from "@/components/shared/header";
import Footer from "@/components/shared/footer";

/** Store layout: header, main content and footer. */
export default function StoreLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <div className={"flex min-h-screen flex-col"}>
            <Header />
            <main className={"flex-1 wrapper"}>
                { children }
            </main>
            <Footer />
        </div>
    );
}
