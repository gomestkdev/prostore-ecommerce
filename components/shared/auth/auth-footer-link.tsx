import Link from "next/link";

type AuthFooterLinkProps = {
    prompt: string;
    href: string;
    label: string;
};

/** Linha auxiliar dos formulários de autenticação (ex.: "Don't have an account? Sign Up"). */
export default function AuthFooterLink({ prompt, href, label }: AuthFooterLinkProps) {
    return (
        <p className="text-sm text-center text-muted-foreground">
            {prompt}{" "}
            <Link href={href} className="link cursor-pointer">
                {label}
            </Link>
        </p>
    );
}
