import type { RequestHandler } from 'express';

import { sendResponse } from '../../utils/sendResponse.js';
import * as orderService from './order.service.js';

export const createCheckout: RequestHandler = async (req, res, next) => {
    try {
        const productId =
            typeof req.body?.productId === 'string'
                ? req.body.productId
                : undefined;

        const result = await orderService.createCheckout(
            req.user!.id,
            productId,
        );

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

export const getMyPurchases: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.getMyPurchases(req.user!.id);

        sendResponse(res, {
            message: 'Purchases retrieved successfully',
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



export const getSellerSales: RequestHandler = async (req, res, next) => {
    try {
        const result = await orderService.getSellerSales(req.user!.id);

        sendResponse(res, {
            message: 'Seller sales retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getAllOrders: RequestHandler = async (req, res, next) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

        const result = await orderService.getAllOrders({
            page,
            limit,
            search: String(req.query.search ?? ''),
            status: String(req.query.status ?? ''),
            paymentStatus: String(req.query.paymentStatus ?? ''),
        });

        sendResponse(res, {
            message: 'All orders retrieved successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
