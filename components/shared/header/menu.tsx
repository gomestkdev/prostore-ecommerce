import { Suspense } from "react";
import { EllipsisVertical, ShoppingCart } from "lucide-react";
import ModeToggle from "@/components/shared/header/mode-toggle";
import ButtonLink from "@/components/shared/navigation/button-link";
import UserButton, { UserButtonFallback } from "@/components/shared/header/user-button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES } from "@/lib/constants/routes";

/** Theme toggle, cart link and user button, shared by the desktop and mobile menus. */
function MenuItems() {
    return (
        <>
            <ModeToggle />
            <ButtonLink variant={"ghost"} href={ ROUTES.cart }>
                <ShoppingCart /> Cart
            </ButtonLink>
            <Suspense fallback={ <UserButtonFallback /> }>
                <UserButton />
            </Suspense>
        </>
    );
}

/** Header navigation: inline on desktop, inside a sheet on mobile. */
export default function Menu() {
    return (
        <div className={"flex justify-end gap-3"}>
            <nav className={"hidden md:flex w-full max-w-xs gap-1"} aria-label={"Main"}>
                <MenuItems />
            </nav>

            <nav className={"md:hidden"} aria-label={"Main (mobile)"}>
                <Sheet>
                    <SheetTrigger className={"align-middle"} aria-label={"Open menu"}>
                        <EllipsisVertical />
                    </SheetTrigger>
                    <SheetContent className={"flex flex-col items-start"}>
                        <SheetTitle>Menu</SheetTitle>
                        <SheetDescription className={"sr-only"}>
                            Navigation menu
                        </SheetDescription>
                        <MenuItems />
                    </SheetContent>
                </Sheet>
            </nav>
        </div>
    );
}
