import { z } from 'zod';

export const createSellerApplicationSchema = z.object({
    storeName: z.string().trim().min(3).max(60),
    description: z.string().trim().min(20).max(1000),
});

export const reviewSellerApplicationSchema = z.discriminatedUnion('status', [
    z.object({
        status: z.literal('approved'),
    }),
    z.object({
        status: z.literal('rejected'),
        rejectionReason: z.string().trim().min(5).max(500),
    }),
]);

export type CreateSellerApplicationInput = z.infer<
    typeof createSellerApplicationSchema
>;

export type ReviewSellerApplicationInput = z.infer<
    typeof reviewSellerApplicationSchema
>;
