import type { RequestHandler } from 'express';
import * as service from './product.service.js';
import { uploadImage } from '../../utils/uploadImage.js';
import { ApiError } from '../../utils/ApiError.js';

export const getMyProducts: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const products = await service.getMyProducts(req.user.id);

        res.status(200).json({
            success: true,
            message: 'Products retrieved successfully',
            data: products,
        });
    } catch (error) {
        next(error);
    }
};

export const getProductById: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const productId = req.params.id;

        if (typeof productId !== 'string') {
            throw new ApiError(400, 'Invalid product ID');
        }

        const product = await service.getProductById(productId, req.user.id);

        res.status(200).json({
            success: true,
            message: 'Product retrieved successfully',
            data: product,
        });
    } catch (error) {
        next(error);
    }
};

export const createProduct: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const product = await service.createProduct(req.body, req.user.id);

        res.status(201).json({
            success: true,
            message: 'Product submitted for approval',
            data: product,
        });
    } catch (error) {
        next(error);
    }
};

export const updateProduct: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const productId = req.params.id;

        if (typeof productId !== 'string') {
            throw new ApiError(400, 'Invalid product ID');
        }

        const product = await service.updateProduct(
            productId,
            req.user.id,
            req.body,
        );

        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: product,
        });
    } catch (error) {
        next(error);
    }
};

export const uploadProductImage: RequestHandler = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Image file is required');
        }

        const image = await uploadImage(req.file.buffer, 'products');

        res.status(200).json({
            success: true,
            message: 'Product image uploaded successfully',
            data: image,
        });
    } catch (error) {
        next(error);
    }
};
