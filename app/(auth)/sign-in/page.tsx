import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import Logo from "@/public/images/logo.svg";
import { APP_NAME } from "@/lib/constants";
import { auth } from "@/auth";
import CredentialsSignInForm from "@/app/(auth)/sign-in/credentials-signin-form";

export const metadata: Metadata = {
    title: "Sign In",
};

type SignInPageProps = {
    searchParams: Promise<{
        callbackUrl?: string;
    }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
    const { callbackUrl } = await searchParams;
    const session = await auth();

    if (session) {
        redirect(callbackUrl || "/");
    }

    return (
        <div className="w-full max-w-md mx-auto">
            <Card>
                <CardHeader className="space-y-4">
                    <Link href="/" className="flex-center cursor-pointer">
                        <Image
                            src={Logo}
                            alt={`${APP_NAME} Logo`}
                            width={100}
                            height={100}
                            priority
                        />
                    </Link>
                    <CardTitle className="text-center">Sign In</CardTitle>
                    <CardDescription className="text-center">
                        Sign in to your account
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <CredentialsSignInForm />
                </CardContent>
            </Card>
        </div>
    );
}
