import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: error.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            })),
        });
    }

    const statusCode = error instanceof ApiError ? error.statusCode : 500;

    const message =
        error instanceof ApiError ? error.message : 'Internal server error';

    if (statusCode === 500) {
        console.error(error);
    }

    return res.status(statusCode).json({
        success: false,
        message,
    });
};
