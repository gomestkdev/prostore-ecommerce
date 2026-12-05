import { z } from "zod";
import { formatNumberWithDecimal } from "@/lib/utils";

const minString = (field: string, min = 3) =>
    z.string().min(min, `${field} must be at least ${min} characters.`);

const currency = z
    .string()
    .trim()
    .min(1, "Price is required.")
    .refine(
        (value) => /^\d+\.\d{2}$/.test(formatNumberWithDecimal(Number(value))),
        "Price must have exactly two decimal places."
    );

export const insertProductSchema = z.object({
    name: minString("Name"),
    slug: minString("Slug"),
    category: minString("Category"),
    brand: minString("Brand"),
    description: minString("Description"),
    stock: z.coerce.number(),
    images: z.array(z.string()).min(1, "Product must have at least one image."),
    isFeatured: z.boolean(),
    banner: z.string().nullable(),
    price: currency,
});
