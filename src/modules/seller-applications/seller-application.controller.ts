import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/sendResponse.js';
import * as service from './seller-application.service.js';

export const getMyApplication: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const data = await service.getMyApplication(req.user.id);

    sendResponse(res, {
        message: 'Application retrieved successfully',
        data,
    });
};

export const createApplication: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const data = await service.createApplication(req.user.id, req.body);

    sendResponse(res, {
        statusCode: 201,
        message: 'Seller application submitted successfully',
        data,
    });
};

export const getAllApplications: RequestHandler = async (_req, res) => {
    const data = await service.getAllApplications();

    sendResponse(res, {
        message: 'Applications retrieved successfully',
        data,
    });
};

export const reviewApplication: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    const data = await service.reviewApplication(
        req.params.id as string,
        req.user.id,
        req.body,
    );

    sendResponse(res, {
        message: 'Application reviewed successfully',
        data,
    });
};
