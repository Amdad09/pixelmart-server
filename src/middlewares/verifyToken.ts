import type { RequestHandler } from 'express';
import { auth } from '../config/auth.js';
import { USER_ROLES, type UserRole } from '../constants/roles.js';
import { ApiError } from '../utils/ApiError.js';

export const verifyToken: RequestHandler = async (req, _res, next) => {
    try {
        const headers = new Headers();

        if (req.headers.cookie) {
            headers.set('cookie', req.headers.cookie);
        }

        if (req.headers.authorization) {
            headers.set('authorization', req.headers.authorization);
        }

        const session = await auth.api.getSession({ headers });

        if (!session) {
            throw new ApiError(401, 'Authentication required');
        }

        const user = session.user as typeof session.user & {
            role?: string;
            isBlocked?: boolean;
        };

        if (user.isBlocked) {
            throw new ApiError(403, 'Your account has been blocked');
        }

        if (!USER_ROLES.includes(user.role as UserRole)) {
            throw new ApiError(403, 'Invalid user role');
        }

        req.user = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role as UserRole,
            isBlocked: user.isBlocked ?? false,
        };

        next();
    } catch (error) {
        next(error);
    }
};
