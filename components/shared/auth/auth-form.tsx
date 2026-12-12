"use client";

import ActionForm, { type ActionFormProps } from "@/components/shared/form/action-form";
import { useCallbackUrl } from "@/hooks/use-callback-url";

/**
 * `ActionForm` com o `callbackUrl` (já validado) da URL atual como campo
 * oculto, usado pelas server actions para redirecionar após o login.
 */
export default function AuthForm<TField extends string>(props: ActionFormProps<TField>) {
    const callbackUrl = useCallbackUrl();

    return <ActionForm {...props} hiddenFields={{ ...props.hiddenFields, callbackUrl }} />;
}
