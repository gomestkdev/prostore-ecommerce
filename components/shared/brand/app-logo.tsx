import Image from "next/image";
import { APP_NAME } from "@/lib/constants";
import Logo from "@/public/images/logo.svg";

type AppLogoProps = {
    /** Rendered width and height in pixels (the logo is square). */
    size?: number;
    /** Above-the-fold logos load eagerly with high fetch priority. */
    priority?: boolean;
    className?: string;
};

/** Application logo with a descriptive `alt`, shared by the header, auth card and 404 page. */
export default function AppLogo({ size = 50, priority = true, className }: AppLogoProps) {
    return (
        <Image
            src={Logo}
            alt={`${APP_NAME} Logo`}
            width={size}
            height={size}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className={className}
        />
    );
}
