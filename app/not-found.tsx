import Image from "next/image";
import Link from "next/link";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import Logo from "@/public/images/logo.svg";

export default function NotFoundPage() {
    return (
        <main className={"flex flex-col items-center justify-center min-h-screen px-4"}>
            <Image
                src={ Logo }
                height={ 50 }
                width={ 50 }
                alt={ `${APP_NAME} Logo` }
                loading={ "eager" }
            />

            <div className={"p-6 w-full max-w-md rounded-lg shadow-md text-center space-y-4"}>
                <h1 className={"text-3xl font-bold"}>Not Found</h1>
                <p className={"text-destructive"}>Could not find requested page.</p>

                <Button
                    variant={"outline"}
                    nativeButton={ false }
                    render={ <Link href={ ROUTES.home } /> }
                >
                    Back To Home
                </Button>
            </div>
        </main>
    );
}
