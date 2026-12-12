import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { theme } = vi.hoisted(() => ({ theme: { current: "dark", setTheme: vi.fn() } }));

vi.mock("next-themes", () => ({ useTheme: () => ({ theme: theme.current, setTheme: theme.setTheme }) }));

import ModeToggle from "@/components/shared/header/mode-toggle";

describe("ModeToggle", () => {
    it("renders an accessible theme trigger after mounting", () => {
        render(<ModeToggle />);

        expect(screen.getByRole("button", { name: "Change theme" })).toBeInTheDocument();
    });
});
