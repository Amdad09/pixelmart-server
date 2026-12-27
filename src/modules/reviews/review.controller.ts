import type { RequestHandler } from 'express';

import { sendResponse } from '../../utils/sendResponse.js';
import * as reviewService from './review.service.js';

export const createReview: RequestHandler = async (req, res, next) => {
    try {
        const result = await reviewService.createReview(req.user!.id, req.body);

        sendResponse(res, {
            statusCode: 201,
            message: 'Review submitted successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyReviews: RequestHandler = async (req, res, next) => {
    try {
        const result = await reviewService.getMyReviews(req.user!.id);

        sendResponse(res, {
            message: 'Your reviews retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getProductReviews: RequestHandler = async (req, res, next) => {
    try {
        const result = await reviewService.getProductReviews(
            String(req.params.productId),
        );

        sendResponse(res, {
            message: 'Product reviews retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
export const getAllReviews: RequestHandler = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
        const search = String(req.query.search || '').trim();

        const ratingValue = Number(req.query.rating);
        const rating =
            Number.isInteger(ratingValue) &&
            ratingValue >= 1 &&
            ratingValue <= 5
                ? ratingValue
                : undefined;

        const result = await reviewService.getAllReviews({
            page,
            limit,
            search,
            rating,
        });

        sendResponse(res, {
            message: 'Reviews retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteReview: RequestHandler = async (req, res, next) => {
    try {
        const result = await reviewService.deleteReview(String(req.params.id));

        sendResponse(res, {
            message: 'Review deleted successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};