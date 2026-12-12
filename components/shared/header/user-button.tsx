import { connection } from "next/server";
import { UserIcon } from "lucide-react";
import { auth } from "@/auth";
import Skeleton from "@/components/shared/feedback/skeleton";
import ButtonLink from "@/components/shared/navigation/button-link";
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

/** Placeholder shown while the session is resolved. */
export function UserButtonFallback() {
    return <Skeleton className="h-8 w-8 rounded-full" />;
}

/** Sign-in link for visitors or user menu (name, e-mail, sign-out) for authenticated users. */
export default async function UserButton() {
    // Mark this subtree as dynamic before reading the session: Auth.js uses `crypto`,
    // which is not allowed during prerendering with Cache Components.
    await connection();
    const session = await auth();

    if (!session?.user) {
        return (
            <ButtonLink variant="default" href={ROUTES.signIn}>
                <UserIcon /> Sign In
            </ButtonLink>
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
