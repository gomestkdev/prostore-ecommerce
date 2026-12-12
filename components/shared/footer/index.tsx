import { cacheLife } from "next/cache";
import { APP_NAME } from "@/lib/constants";

async function getCurrentYear() {
    "use cache";
    // Revalidado diariamente para que a virada de ano não dependa de novo deploy.
    cacheLife("days");
    return new Date().getFullYear();
}

export default async function Footer() {
    const currentYear = await getCurrentYear();

    return (
        <footer className={"border-t p-5 flex-center"}>
            { currentYear } | { APP_NAME }. All rights reserved.
        </footer>
    );
}