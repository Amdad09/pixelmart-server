import { z } from 'zod';
import { connectDB, getDB, closeDB } from '../config/db.js';

const adminSchema = z.object({
    ADMIN_NAME: z.string().min(2),
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(8),
});

const seedAdmin = async () => {
    let connected = false;

    try {
        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = adminSchema.parse(
            process.env,
        );

        await connectDB();
        connected = true;

        const { auth } = await import('../config/auth.js');

        const users = getDB().collection('user');

        const existingUser = await users.findOne({
            email: ADMIN_EMAIL,
        });

        if (existingUser) {
            await users.updateOne(
                { email: ADMIN_EMAIL },
                { $set: { role: 'admin' } },
            );

            console.log('Existing account promoted to admin.');
            return;
        }

        await auth.api.signUpEmail({
            body: {
                name: ADMIN_NAME,
                email: ADMIN_EMAIL,
                password: ADMIN_PASSWORD,
            },
        });

        const result = await users.updateOne(
            { email: ADMIN_EMAIL },
            { $set: { role: 'admin' } },
        );

        if (result.matchedCount !== 1) {
            throw new Error(
                'Admin account was created, but role update failed.',
            );
        }

        console.log('Admin account created successfully.');
    } catch (error) {
        console.error('Admin seeding failed:', error);
        process.exitCode = 1;
    } finally {
        if (connected) {
            await closeDB();
        }
    }
};

seedAdmin();
