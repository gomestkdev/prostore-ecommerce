import { cacheLife } from "next/cache";
import { APP_NAME } from "@/lib/constants";

/** Current year, cached so the footer stays part of the static shell. */
async function getCurrentYear() {
    "use cache";
    // Revalidated daily so the year rollover does not depend on a new deployment.
    cacheLife("days");
    return new Date().getFullYear();
}

/** Site footer with copyright line. */
export default async function Footer() {
    const currentYear = await getCurrentYear();

    return (
        <footer className={"border-t p-5 flex-center"}>
            { currentYear } | { APP_NAME }. All rights reserved.
        </footer>
    );
}
