"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon, SunMoon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const THEMES = [
    { value: "light", label: "Light", Icon: SunIcon },
    { value: "dark", label: "Dark", Icon: MoonIcon },
    { value: "system", label: "System", Icon: SunMoon },
] as const;

function useMounted() {
    return useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );
}

export default function ModeToggle() {
    const mounted = useMounted();
    const { theme, setTheme } = useTheme();

    if (!mounted) {
        return null;
    }

    const ActiveIcon = THEMES.find((item) => item.value === theme)?.Icon ?? SunIcon;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant={"ghost"}
                        size={"icon"}
                        className={"focus-visible:ring-0 focus-visible:ring-offset-0 cursor-pointer"}
                    />
                }
            >
                <ActiveIcon />
            </DropdownMenuTrigger>

            <DropdownMenuContent align={"end"}>
                <DropdownMenuGroup>
                    <DropdownMenuLabel>Appearance</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    { THEMES.map(({ value, label, Icon }) => (
                        <DropdownMenuItem
                            key={ value }
                            className={"cursor-pointer"}
                            onClick={ () => setTheme(value) }
                        >
                            <Icon />
                            { label }
                        </DropdownMenuItem>
                    )) }
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
