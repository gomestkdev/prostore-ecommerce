import { formatCurrency, splitPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type ProductPriceProps = {
    value: number | string;
    className?: string;
};

/** Price with superscript symbol and cents; the full amount is announced to screen readers. */
export default function ProductPrice({ value, className }: ProductPriceProps) {
    const { integer, cents } = splitPrice(value);

    return (
        <p className={cn("text-2xl", className)}>
            <span className="sr-only">{formatCurrency(value)}</span>
            <span aria-hidden>
                <span className="text-xs align-super">$</span>
                {integer}
                <span className="text-xs align-super">.{cents}</span>
            </span>
        </p>
    );
}
