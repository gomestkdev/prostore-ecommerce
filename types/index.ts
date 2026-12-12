import { z } from "zod";
import { insertProductSchema } from "@/lib/validator";

export type Product = z.infer<typeof insertProductSchema> & {
    id: string;
    rating: string;
    createdAt: Date;
};

/** Estado retornado pelas server actions de autenticação (consumido por `useActionState`). */
export type AuthActionState = {
    success: boolean;
    message: string;
};
