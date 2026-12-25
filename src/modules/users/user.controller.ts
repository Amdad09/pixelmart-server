import type { RequestHandler } from 'express';
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import * as service from './user.service.js';
import { userQuerySchema } from './user.validation.js';

export const getUsers: RequestHandler = async (req, res, next) => {
    try {
        const query = userQuerySchema.safeParse(req.query);

        if (!query.success) {
            throw new ApiError(400, 'Invalid user filters');
        }

        const result = await service.getAllUsers(query.data);

        res.status(200).json({
            success: true,
            message: 'Users retrieved successfully',
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const updateBlockStatus: RequestHandler = async (req, res, next) => {
    try {
        const body = z
            .object({
                isBlocked: z.boolean(),
            })
            .safeParse(req.body);

        if (!body.success) {
            throw new ApiError(400, 'Invalid block status');
        }

        const result = await service.updateUserBlockStatus(
            String(req.params.id),
            req.user!.id,
            body.data.isBlocked,
        );

        res.status(200).json({
            success: true,
            message: 'User status updated successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
