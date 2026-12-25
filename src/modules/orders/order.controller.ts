import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/sendResponse.js';
import * as orderService from './order.service.js';

export const createCheckout: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.createCheckout(req.user!.id);

        sendResponse(res, {
            statusCode: 201,
            message: 'Checkout session created',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyOrders: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.getMyOrders(req.user!.id);

        sendResponse(res, {
            message: 'Orders retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyOrder: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.getMyOrderById(
            String(req.params.id),
            req.user!.id,
        );

        sendResponse(res, {
            message: 'Order retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const retryCheckout: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.retryCheckout(
            String(req.params.id),
            req.user!.id,
        );

        sendResponse(res, {
            message: 'Checkout session created',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
