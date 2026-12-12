"use client";

import ActionForm, { type ActionFormProps } from "@/components/shared/form/action-form";
import { useCallbackUrl } from "@/hooks/use-callback-url";

/**
 * `ActionForm` that adds the (already validated) `callbackUrl` of the current
 * URL as a hidden field, used by the server actions to redirect after sign-in.
 */
export default function AuthForm<TField extends string>(props: ActionFormProps<TField>) {
    const callbackUrl = useCallbackUrl();

    return <ActionForm {...props} hiddenFields={{ ...props.hiddenFields, callbackUrl }} />;
}
