import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { APP_NAME, ROUTES } from "@/lib/constants";
import Logo from "@/public/images/logo.svg";

type AuthCardProps = {
    title: string;
    description: string;
    children: ReactNode;
};

/** Visual frame shared by the authentication pages (logo, title and description). */
export default function AuthCard({ title, description, children }: AuthCardProps) {
    return (
        <div className="w-full max-w-md mx-auto">
            <Card>
                <CardHeader className="space-y-4">
                    <Link href={ROUTES.home} className="flex-center cursor-pointer" aria-label={`${APP_NAME} home`}>
                        <Image
                            src={Logo}
                            alt={`${APP_NAME} Logo`}
                            width={100}
                            height={100}
                            loading="eager"
                            fetchPriority="high"
                        />
                    </Link>
                    <CardTitle className="text-center">{title}</CardTitle>
                    <CardDescription className="text-center">{description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">{children}</CardContent>
            </Card>
        </div>
    );
}
