import type { RequestHandler } from 'express';

import { ApiError } from '../../utils/ApiError.js';
import * as fileService from './product-file.service.js';

export const uploadProductFile: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        if (!req.file) {
            throw new ApiError(400, 'Product file is required');
        }

        const file = await fileService.uploadProductFile(
            req.file.buffer,
            req.file.originalname,
            req.file.mimetype,
            req.user.id,
        );

        res.status(201).json({
            success: true,
            message: 'Product file uploaded successfully',
            data: file,
        });
    } catch (error) {
        next(error);
    }
};

export const downloadProductFile: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const productId = req.params.id;

        if (typeof productId !== 'string') {
            throw new ApiError(400, 'Invalid product ID');
        }

        const result = await fileService.getProductDownloadUrl(
            productId,
            req.user.id,
        );

        res.status(200).json({
            success: true,
            message: 'Download link generated successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
