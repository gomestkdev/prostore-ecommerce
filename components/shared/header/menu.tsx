import Link from "next/link";
import { EllipsisVertical, ShoppingCart, UserIcon } from "lucide-react";
import ModeToggle from "@/components/shared/header/mode-toggle";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";

function MenuItems() {
    return (
        <>
            <ModeToggle />
            <Button variant={"ghost"} nativeButton={ false } render={ <Link href={"/cart"} /> }>
                <ShoppingCart /> Cart
            </Button>
            <Button variant={"default"} nativeButton={ false } render={ <Link href={"/sign-in"} /> }>
                <UserIcon /> Sign In
            </Button>
        </>
    );
}

export default function Menu() {
    return (
        <div className={"flex justify-end gap-3"}>
            <nav className={"hidden md:flex w-full max-w-xs gap-1"}>
                <MenuItems />
            </nav>

            <nav className={"md:hidden"}>
                <Sheet>
                    <SheetTrigger className={"align-middle"}>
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
