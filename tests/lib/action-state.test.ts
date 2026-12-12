// @vitest-environment node
import { describe, expect, it } from "vitest";
import { actionFailure, actionSuccess, getFieldError, initialActionState } from "@/lib/action-state";

describe("action-state", () => {
    it("has an empty initial state", () => {
        expect(initialActionState).toEqual({ success: false, message: "" });
    });

    it("builds success and failure states", () => {
        expect(actionSuccess("ok")).toEqual({ success: true, message: "ok" });
        expect(actionFailure("bad", { fieldErrors: { email: ["x"] }, values: { email: "a" } })).toEqual({
            success: false,
            message: "bad",
            fieldErrors: { email: ["x"] },
            values: { email: "a" },
        });
    });

    it("returns the first error of a field", () => {
        const state = actionFailure<"email" | "name">("bad", { fieldErrors: { email: ["first", "second"] } });
        expect(getFieldError(state, "email")).toBe("first");
        expect(getFieldError(state, "name")).toBeUndefined();
    });
});
