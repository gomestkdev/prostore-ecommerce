import Image from "next/image";
import LoadingState from "@/components/shared/feedback/loading-state";
import Loader from "@/assets/images/loader.gif";

/** Route-level loading UI: accessible status region with a decorative spinner. */
export default function LoadingPage() {
    return (
        <LoadingState className={"flex items-center justify-center h-screen w-screen"}>
            <Image
                src={ Loader }
                height={ 150 }
                width={ 150 }
                alt={""}
                aria-hidden
                unoptimized={ true }
                className={"w-auto h-auto"}
            />
        </LoadingState>
    );
}
