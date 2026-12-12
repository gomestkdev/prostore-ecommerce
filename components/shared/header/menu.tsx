import { Suspense } from "react";
import Link from "next/link";
import { EllipsisVertical, ShoppingCart } from "lucide-react";
import ModeToggle from "@/components/shared/header/mode-toggle";
import UserButton, { UserButtonFallback } from "@/components/shared/header/user-button";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES } from "@/lib/constants/routes";

function MenuItems() {
    return (
        <>
            <ModeToggle />
            <Button variant={"ghost"} nativeButton={ false } render={ <Link href={ ROUTES.cart } /> }>
                <ShoppingCart /> Cart
            </Button>
            <Suspense fallback={ <UserButtonFallback /> }>
                <UserButton />
            </Suspense>
        </>
    );
}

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
