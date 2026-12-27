import { z } from 'zod';

export const createReviewSchema = z.object({
    body: z.object({
        productId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product ID'),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().min(10).max(1000),
    }),
});
