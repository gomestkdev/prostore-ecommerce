"use client";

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
import { useMounted } from "@/hooks/use-mounted";

const THEMES = [
    { value: "light", label: "Light", Icon: SunIcon },
    { value: "dark", label: "Dark", Icon: MoonIcon },
    { value: "system", label: "System", Icon: SunMoon },
] as const;

/** Light/dark/system theme switcher. Renders only after mount to avoid hydration mismatches. */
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
                        aria-label={"Change theme"}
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
