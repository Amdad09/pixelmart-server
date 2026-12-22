import type { Response } from 'express';

interface SendResponseOptions<T> {
    statusCode?: number;
    success?: boolean;
    message: string;
    data?: T;
}

export const sendResponse = <T>(
    res: Response,
    options: SendResponseOptions<T>,
) => {
    const { statusCode = 200, success = true, message, data = null } = options;

    return res.status(statusCode).json({
        success,
        message,
        data,
    });
};
