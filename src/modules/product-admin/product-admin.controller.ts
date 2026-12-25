import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import * as service from './product-admin.service.js';
import {
    adminProductQuerySchema,
    reviewProductSchema,
} from './product-admin.validation.js';

export const getAdminProducts: RequestHandler = async (req, res, next) => {
    try {
        const parsed = adminProductQuerySchema.safeParse(req.query);

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid product filters');
        }

        const result = await service.getAdminProducts(parsed.data);

        res.status(200).json({
            success: true,
            message: 'Products retrieved successfully',
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const reviewProduct: RequestHandler = async (req, res, next) => {
    try {
        const parsed = reviewProductSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid product review data');
        }

        const result = await service.reviewProduct(
            String(req.params.id),
            parsed.data,
        );

        res.status(200).json({
            success: true,
            message: 'Product reviewed successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
