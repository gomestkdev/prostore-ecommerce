import Skeleton from "@/components/shared/feedback/skeleton";
import LoadingState from "@/components/shared/feedback/loading-state";

/** Placeholder da grade de produtos durante o streaming. */
export function ProductListSkeleton({ count = 4 }: { count?: number }) {
    return (
        <LoadingState label="Loading products..." className="my-10">
            <Skeleton className="mb-4 h-8 w-56" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: count }, (_, index) => (
                    <Skeleton key={index} className="h-96 w-full max-w-sm rounded-xl" />
                ))}
            </div>
        </LoadingState>
    );
}

/** Placeholder da página de detalhes do produto. */
export function ProductDetailsSkeleton() {
    return (
        <LoadingState label="Loading product..." className="grid grid-cols-1 md:grid-cols-5 gap-6 py-5">
            <Skeleton className="col-span-2 aspect-square w-full" />
            <div className="col-span-2 space-y-4 p-5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-28 rounded-full" />
                <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-40 w-full rounded-xl" />
        </LoadingState>
    );
}
