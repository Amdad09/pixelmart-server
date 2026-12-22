import 'dotenv/config'
import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),
    MONGODB_URI: z.string().min(1),
    DB_NAME: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url()
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
    console.error('Invalid environment variables:');
    result.error.issues.forEach(issue => {
        console.error(`-${issue.path.join('.')}: ${issue.message}`)
    })
    process.exit(1);
}
export const env = result.data;