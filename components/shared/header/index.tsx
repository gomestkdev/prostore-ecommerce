import Link from "next/link";
import AppLogo from "@/components/shared/brand/app-logo";
import Menu from "@/components/shared/header/menu";
import { APP_NAME, ROUTES } from "@/lib/constants";

/** Site header: logo/home link and navigation menu. */
export default function Header() {
    return (
        <header className={"w-full border-b"}>
            <div className={"wrapper flex-between"}>
                <Link href={ ROUTES.home } className={"flex-start"}>
                    <AppLogo size={ 50 } />
                    <span className={"hidden lg:block font-bold text-2xl ml-3"}>
                        { APP_NAME }
                    </span>
                </Link>

                <Menu />
            </div>
        </header>
    );
}
