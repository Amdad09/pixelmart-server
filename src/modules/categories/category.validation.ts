import { z } from 'zod';

export const createCategorySchema = z.object({
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(300).default(''),
    imageUrl: z.url(),
    imagePublicId: z.string().min(1, 'Image public ID is required'),
});

export const updateCategorySchema = z
    .object({
        name: z.string().trim().min(2).max(50).optional(),
        description: z.string().trim().max(300).optional(),
        imageUrl: z.url().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field is required',
    });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export const updateCategoryStatusSchema = z.object({
    isActive: z.boolean(),
});