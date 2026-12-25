import { z } from 'zod';

export const userQuerySchema = z.object({
    search: z.string().trim().optional(),
    role: z.enum(['buyer', 'seller', 'admin']).optional(),
    status: z.enum(['active', 'blocked']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type UserQuery = z.infer<typeof userQuerySchema>;
