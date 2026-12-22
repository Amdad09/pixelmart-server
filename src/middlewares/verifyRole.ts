import type { RequestHandler } from 'express';
import type { UserRole } from '../constants/roles.js';
import { ApiError } from '../utils/apiError.js';
// import { ApiError } from '../utils/ApiError.js';

export const verifyRole = (...allowedRoles: UserRole[]): RequestHandler => {
    return (req, _res, next) => {
        if (!req.user) {
            return next(new ApiError(401, 'Authentication required'));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(new ApiError(403, 'You do not have permission'));
        }

        next();
    };
};
