import { z } from 'zod';

export const createProductSchema = z.object({
    title: z.string().trim().min(3).max(100),
    description: z.string().trim().min(20).max(5000),
    price: z.number().positive().max(1000000),
    categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
    imageUrl: z.string().url(),
    imagePublicId: z.string().min(1),
});

export const updateProductSchema = createProductSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field is required',
    });
