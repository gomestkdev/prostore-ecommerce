import { Badge } from "@/components/ui/badge";

type StockBadgeProps = {
    stock: number;
    className?: string;
};

/** Product stock status. */
export default function StockBadge({ stock, className }: StockBadgeProps) {
    return stock > 0 ? (
        <Badge variant="outline" className={className}>In Stock</Badge>
    ) : (
        <Badge variant="destructive" className={className}>Out of Stock</Badge>
    );
}
