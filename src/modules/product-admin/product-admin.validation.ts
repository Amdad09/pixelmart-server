import { z } from 'zod';

export const adminProductQuerySchema = z.object({
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const reviewProductSchema = z.discriminatedUnion('status', [
    z.object({
        status: z.literal('approved'),
    }),
    z.object({
        status: z.literal('rejected'),
        rejectionReason: z.string().trim().min(5).max(500),
    }),
]);
