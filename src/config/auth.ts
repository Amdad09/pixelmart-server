import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';

import { client } from './db.js';
import { env } from './env.js';

const db = client.db(env.DB_NAME);

export const auth = betterAuth({
    trustedOrigins: ['http://localhost:3000', env.CLIENT_URL],

    database: mongodbAdapter(db, {
        client,
    }),

    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,

    advanced: {
        defaultCookieAttributes: {
            sameSite: 'none',
            secure: true,
            httpOnly: true,
        },
    },

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
    },

    socialProviders: {
        google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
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
