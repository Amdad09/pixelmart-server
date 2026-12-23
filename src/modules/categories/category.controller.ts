import type { RequestHandler } from 'express';
import * as categoryService from './category.service.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { uploadImage } from '../../utils/uploadImage.js';


export const getActiveCategories: RequestHandler = async (_req, res) => {
    const data = await categoryService.getActiveCategories();

    sendResponse(res, {
        message: 'Categories retrieved successfully',
        data,
    });
};

export const getAllCategories: RequestHandler = async (_req, res) => {
    const data = await categoryService.getAllCategories();

    sendResponse(res, {
        message: 'Categories retrieved successfully',
        data,
    });
};

export const createCategory: RequestHandler = async (req, res) => {
    const data = await categoryService.createCategory(req.body);

    sendResponse(res, {
        statusCode: 201,
        message: 'Category created successfully',
        data,
    });
};

export const updateCategory: RequestHandler = async (req, res) => {
    const data = await categoryService.updateCategory(
        req.params.id as string,
        req.body,
    );

    sendResponse(res, {
        message: 'Category updated successfully',
        data,
    });
};

export const updateCategoryStatus: RequestHandler = async (req, res) => {
    const data = await categoryService.updateCategoryStatus(
        req.params.id as string,
        req.body.isActive,
    );

    sendResponse(res, {
        message: 'Category status updated successfully',
        data,
    });
};



export const uploadCategoryImage: RequestHandler = async (req, res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Image file is required');
        }

        const image = await uploadImage(req.file.buffer, 'categories');

        res.status(200).json({
            success: true,
            message: 'Category image uploaded successfully',
            data: image,
        });
    } catch (error) {
        next(error);
    }
};