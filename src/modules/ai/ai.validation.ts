import { z } from 'zod';

export const aiChatSchema = z.object({
    message: z
        .string()
        .trim()
        .min(2, 'Message must be at least 2 characters')
        .max(500, 'Message cannot exceed 500 characters'),
});
