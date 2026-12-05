import Image from "next/image";
import Loader from "@/public/images/loader.gif";

export default function LoadingPage() {
    return (
        <div className={"flex items-center justify-center h-screen w-screen"}>
            <Image
                src={ Loader }
                height={ 150 }
                width={ 150 }
                alt={"Loading..."}
                unoptimized={ true }
                className={"w-auto h-auto"}
            />
        </div>
    );
}
