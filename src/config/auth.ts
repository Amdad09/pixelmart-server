import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { client } from './db.js';
import { env } from './env.js';

const db = client.db(env.DB_NAME);

export const auth = betterAuth({
    trustedOrigins: ['http://localhost:3000'],

    database: mongodbAdapter(db, {
        client,
    }),

    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
    },

    user: {
        additionalFields: {
            role: {
                type: ['buyer', 'seller', 'admin'],
                required: false,
                input: false,
                defaultValue: 'buyer',
            },

            isBlocked: {
                type: 'boolean',
                required: false,
                input: false,
                defaultValue: false,
            },

            phone: {
                type: 'string',
                required: false,
            },

            bio: {
                type: 'string',
                required: false,
            },
        },
    },
});
