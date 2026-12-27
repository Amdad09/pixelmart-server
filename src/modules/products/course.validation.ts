import { z } from 'zod';

export const lessonParamsSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/),
    moduleIndex: z.coerce.number().int().min(0),
    lessonIndex: z.coerce.number().int().min(0),
});

export const updateLessonProgressSchema = z.object({
    moduleIndex: z.number().int().min(0),
    lessonIndex: z.number().int().min(0),
    completed: z.boolean(),
});
