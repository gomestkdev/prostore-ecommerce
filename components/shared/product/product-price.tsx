import { cn } from "@/lib/utils";

type ProductPriceProps = {
    value: number;
    className?: string;
};

export default function ProductPrice({ value, className }: ProductPriceProps) {
    const [intValue, floatValue] = value.toFixed(2).split(".");

    return (
        <p className={ cn("text-2xl", className) }>
            <span className={"text-xs align-super"}>$</span>
            { intValue }
            <span className={"text-xs align-super"}>.{ floatValue }</span>
        </p>
    );
}
