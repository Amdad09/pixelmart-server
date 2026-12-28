import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(1),
    DB_NAME: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    CLOUDINARY_CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),
    STRIPE_SECRET_KEY: z.string().min(1),
    STRIPE_WEBHOOK_SECRET: z.string().min(1),
    STRIPE_CURRENCY: z.string().default('bdt'),
    CLIENT_URL: z.url(),

    GOOGLE_CLIENT_SECRET: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    
    GEMINI_API_KEY: z.string().min(1),
    GEMINI_MODEL: z.string().default('gpt-6.3-astra'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error('Invalid environment variables:');

    result.error.issues.forEach((issue) => {
        console.error(`- ${issue.path.join('.')}: ${issue.message}`);
    });

    process.exit(1);
}

export const env = result.data;
