import type { ReactNode } from "react";
import Header from "@/components/shared/header";
import Footer from "@/components/shared/footer";

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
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