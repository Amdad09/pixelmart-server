import { z } from 'zod';

export const userQuerySchema = z.object({
    search: z.string().trim().optional(),
    role: z.enum(['buyer', 'seller', 'admin']).optional(),
    status: z.enum(['active', 'blocked']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const updateMyProfileSchema = z
    .object({
        name: z.string().trim().min(2).max(80).optional(),
        image: z.string().trim().url().or(z.literal('')).optional(),
        phone: z.string().trim().max(20).optional(),
        bio: z.string().trim().max(300).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0);

export const updateSellerProfileSchema = z
    .object({
        storeName: z
            .string()
            .trim()
            .min(2)
            .max(80)
            .or(z.literal(''))
            .optional(),
        storeDescription: z.string().trim().max(500).optional(),
        storeLogo: z.string().trim().url().or(z.literal('')).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0);

export type UserQuery = z.infer<typeof userQuerySchema>;
export type UpdateMyProfile = z.infer<typeof updateMyProfileSchema>;
export type UpdateSellerProfile = z.infer<typeof updateSellerProfileSchema>;
