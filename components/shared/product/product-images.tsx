"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type ProductImagesProps = {
    images: string[];
    alt?: string;
    className?: string;
};

/** Product gallery: main image plus selectable thumbnails. */
export default function ProductImages({ images, alt = "Product image", className }: ProductImagesProps) {
    const [currentImage, setCurrentImage] = useState(0);

    if (!images?.length) {
        return null;
    }

    return (
        <div className={ cn("space-y-4", className) }>
            <Image
                src={ images[currentImage] }
                alt={ alt }
                width={ 1000 }
                height={ 1000 }
                sizes={"(min-width: 768px) 40vw, 100vw"}
                loading={"eager"}
                fetchPriority={"high"}
                className={"min-h-75 object-cover rounded-lg"}
            />
            <div className={"flex gap-2"}>
                { images.map((img, index) => (
                    <button
                        key={ img }
                        type={"button"}
                        onClick={ () => setCurrentImage(index) }
                        aria-label={ `Show image ${index + 1}` }
                        aria-pressed={ currentImage === index }
                        className={ cn(
                            "border rounded-sm overflow-hidden cursor-pointer hover:border-orange-600",
                            currentImage === index && "border-orange-500"
                        ) }
                    >
                        <Image
                            src={ img }
                            alt={ `${alt} - thumbnail ${index + 1}` }
                            width={ 100 }
                            height={ 100 }
                            sizes={"100px"}
                        />
                    </button>
                )) }
            </div>
        </div>
    );
}
