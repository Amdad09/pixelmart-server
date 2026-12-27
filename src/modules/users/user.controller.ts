import type { RequestHandler } from 'express';
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import * as service from './user.service.js';
import {
    userQuerySchema,
    updateMyProfileSchema,
    updateSellerProfileSchema,
} from './user.validation.js';
import { uploadImage } from '../../utils/uploadImage.js';

export const getMyProfile: RequestHandler = async (req, res, next) => {
    try {
        const data = await service.getMyProfile(req.user!.id);

        res.status(200).json({
            success: true,
            message: 'Profile retrieved successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const updateMyProfile: RequestHandler = async (req, res, next) => {
    try {
        const parsed = updateMyProfileSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid profile information');
        }

        const data = await service.updateMyProfile(req.user!.id, parsed.data);

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const getSellerProfile: RequestHandler = async (req, res, next) => {
    try {
        const data = await service.getSellerProfile(req.user!.id);

        res.status(200).json({
            success: true,
            message: 'Seller profile retrieved successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSellerProfile: RequestHandler = async (req, res, next) => {
    try {
        const parsed = updateSellerProfileSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid store information');
        }

        const data = await service.updateSellerProfile(
            req.user!.id,
            parsed.data,
        );

        res.status(200).json({
            success: true,
            message: 'Store profile updated successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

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

export const uploadProfileImage: RequestHandler = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Profile image is required');
        }

        const image = await uploadImage(req.file.buffer, 'profile-images');

        res.status(200).json({
            success: true,
            message: 'Profile image uploaded successfully',
            data: image,
        });
    } catch (error) {
        next(error);
    }
};

export const uploadStoreLogo: RequestHandler = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Store logo is required');
        }

        const image = await uploadImage(req.file.buffer, 'store-logos');

        res.status(200).json({
            success: true,
            message: 'Store logo uploaded successfully',
            data: image,
        });
    } catch (error) {
        next(error);
    }
};