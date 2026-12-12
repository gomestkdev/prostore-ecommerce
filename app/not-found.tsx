import AppLogo from "@/components/shared/brand/app-logo";
import ButtonLink from "@/components/shared/navigation/button-link";
import { ROUTES } from "@/lib/constants";

/** Global 404 page. */
export default function NotFoundPage() {
    return (
        <main className={"flex flex-col items-center justify-center min-h-screen px-4"}>
            <AppLogo size={ 50 } />

            <div className={"p-6 w-full max-w-md rounded-lg shadow-md text-center space-y-4"}>
                <h1 className={"text-3xl font-bold"}>Not Found</h1>
                <p className={"text-destructive"}>Could not find requested page.</p>

                <ButtonLink variant={"outline"} href={ ROUTES.home }>
                    Back To Home
                </ButtonLink>
            </div>
        </main>
    );
}
