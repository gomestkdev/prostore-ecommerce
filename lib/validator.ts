import { z } from "zod";

const MIN_PASSWORD_LENGTH = 6;

const minString = (field: string, min = 3) =>
    z.string().trim().min(min, `${field} must be at least ${min} characters.`);

/** E-mail normalizado (sem espaços e em minúsculas) antes da validação de formato. */
const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Invalid email address."));

const passwordSchema = z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);

const currency = z
    .string()
    .trim()
    .min(1, "Price is required.")
    .regex(/^\d+(\.\d{1,2})?$/, "Price must have exactly two decimal places.");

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

export const signInFormSchema = z.object({
    email: emailSchema,
    password: passwordSchema,
});

export const signUpFormSchema = z
    .object({
        name: minString("Name"),
        email: emailSchema,
        password: passwordSchema,
        confirmPassword: passwordSchema,
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match.",
        path: ["confirmPassword"],
    });

export type InsertProductInput = z.infer<typeof insertProductSchema>;
export type SignInFormInput = z.infer<typeof signInFormSchema>;
export type SignUpFormInput = z.infer<typeof signUpFormSchema>;
