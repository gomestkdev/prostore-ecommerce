import Image from "next/image";
import Link from "next/link";
import { APP_NAME, ROUTES } from "@/lib/constants";
import Logo from "@/public/images/logo.svg";
import Menu from "@/components/shared/header/menu";

/** Site header: logo/home link and navigation menu. */
export default function Header() {
    return (
        <header className={"w-full border-b"}>
            <div className={"wrapper flex-between"}>
                <Link href={ ROUTES.home } className={"flex-start"}>
                    <Image
                        src={ Logo }
                        alt={ `${APP_NAME} Logo` }
                        height={ 50 }
                        width={ 50 }
                        loading={ "eager" }
                    />
                    <span className={"hidden lg:block font-bold text-2xl ml-3"}>
                        { APP_NAME }
                    </span>
                </Link>

                <Menu />
            </div>
        </header>
    );
}
