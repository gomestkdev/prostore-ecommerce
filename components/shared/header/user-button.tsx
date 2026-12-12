import Link from "next/link";
import { connection } from "next/server";
import { UserIcon } from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutUser } from "@/lib/actions/user.actions";
import { ROUTES } from "@/lib/constants/routes";

export function UserButtonFallback() {
    return <div aria-hidden className="h-8 w-8 rounded-full bg-muted animate-pulse" />;
}

export default async function UserButton() {
    // Marca o trecho como dinâmico antes de ler a sessão: o Auth.js usa `crypto`,
    // o que não é permitido durante o prerender com Cache Components.
    await connection();
    const session = await auth();

    if (!session?.user) {
        return (
            <Button variant="default" nativeButton={false} render={<Link href={ROUTES.signIn} />}>
                <UserIcon /> Sign In
            </Button>
        );
    }

    const { name, email } = session.user;
    const firstInitial = name?.charAt(0).toUpperCase() || "U";

    return (
        <div className="flex gap-2 items-center">
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            aria-label="Open user menu"
                            className="relative w-8 h-8 rounded-full ml-2 flex items-center justify-center bg-muted cursor-pointer"
                        />
                    }
                >
                    {firstInitial}
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                    <DropdownMenuGroup>
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                                <div className="text-sm font-medium leading-none">{name}</div>
                                <div className="text-sm text-muted-foreground leading-none">{email}</div>
                            </div>
                        </DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <form action={signOutUser} className="w-full">
                        <DropdownMenuItem
                            nativeButton
                            closeOnClick={false}
                            render={<button type="submit" className="w-full cursor-pointer" />}
                        >
                            Sign Out
                        </DropdownMenuItem>
                    </form>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
