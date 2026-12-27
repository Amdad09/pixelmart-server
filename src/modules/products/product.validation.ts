import { z } from 'zod';

const courseLessonSchema = z.object({
    _id: z.string().min(1),
    title: z.string().trim().min(2).max(150),
    description: z.string().trim().max(1000).optional(),
    duration: z.number().int().positive().optional(),
    isPreview: z.boolean().default(false),
    muxPlaybackId: z.string().trim().min(1).optional(),
    resources: z
        .array(
            z.object({
                title: z.string().trim().min(1).max(100),
                fileName: z.string().trim().min(1).max(255),
            }),
        )
        .max(20)
        .optional(),
});

const courseModuleSchema = z.object({
    _id: z.string().min(1),
    title: z.string().trim().min(2).max(150),
    lessons: z.array(courseLessonSchema).min(1).max(100),
});

const courseDetailsSchema = z.object({
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    language: z.string().trim().min(2).max(50),
    duration: z.number().int().positive().optional(),
    learningOutcomes: z.array(z.string().trim().min(2).max(200)).max(20),
    requirements: z.array(z.string().trim().min(2).max(200)).max(20),
    modules: z.array(courseModuleSchema).min(1).max(50),
});

const baseProductSchema = z.object({
    title: z.string().trim().min(3).max(100),
    shortDescription: z.string().trim().min(10).max(250).optional(),
    description: z.string().trim().min(20).max(5000),
    price: z.number().positive().max(1000000),
    discountPrice: z.number().positive().optional(),
    categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
    imageUrl: z.string().url(),
    imagePublicId: z.string().min(1),
    previewImages: z.array(z.string().url()).max(10).optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(15).optional(),
    productType: z
        .enum(['course', 'source-code', 'template', 'ebook', 'digital-asset'])
        .default('digital-asset'),
    courseDetails: courseDetailsSchema.optional(),
});

export const createProductSchema = baseProductSchema.superRefine(
    (data, context) => {
        if (
            data.discountPrice !== undefined &&
            data.discountPrice >= data.price
        ) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['discountPrice'],
                message: 'Discount price must be lower than regular price',
            });
        }

        if (data.productType === 'course' && !data.courseDetails) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['courseDetails'],
                message: 'Course details are required for course products',
            });
        }

        if (data.productType !== 'course' && data.courseDetails) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['courseDetails'],
                message: 'Course details are only allowed for course products',
            });
        }
    },
);

export const updateProductSchema = baseProductSchema
    .partial()
    .superRefine((data, context) => {
        if (
            data.price !== undefined &&
            data.discountPrice !== undefined &&
            data.discountPrice >= data.price
        ) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['discountPrice'],
                message: 'Discount price must be lower than regular price',
            });
        }

        if (data.productType === 'course' && !data.courseDetails) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['courseDetails'],
                message: 'Course details are required for course products',
            });
        }

        if (Object.keys(data).length === 0) {
            context.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'At least one field is required',
            });
        }
    });
