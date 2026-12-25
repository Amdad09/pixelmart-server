import type { RequestHandler } from 'express';

import { cartService } from './cart.service.js';
import { addToCartSchema, updateCartItemSchema } from './cart.validation.js';
import { ApiError } from '../../utils/ApiError.js';

const getUserId = (req: Parameters<RequestHandler>[0]) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    return req.user.id;
};

export const cartController = {
    getCart: (async (req, res) => {
        const result = await cartService.getCart(getUserId(req));
        res.status(200).json({
            success: true,
            message: 'Cart fetched',
            data: result,
        });
    }) as RequestHandler,

    addItem: (async (req, res) => {
        const parsed = addToCartSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(
                400,
                parsed.error.issues[0]?.message ?? 'Invalid input',
            );
        }

        const result = await cartService.addItem(
            getUserId(req),
            parsed.data.productId,
            parsed.data.quantity,
        );

        res.status(200).json({
            success: true,
            message: 'Added to cart',
            data: result,
        });
    }) as RequestHandler,

    updateItem: (async (req, res) => {
        const parsed = updateCartItemSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(
                400,
                parsed.error.issues[0]?.message ?? 'Invalid quantity',
            );
        }

        const result = await cartService.updateItem(
            getUserId(req),
            String(req.params.productId),
            parsed.data.quantity,
        );

        res.status(200).json({
            success: true,
            message: 'Cart updated',
            data: result,
        });
    }) as RequestHandler,

    removeItem: (async (req, res) => {
        const result = await cartService.removeItem(
            getUserId(req),
            String(req.params.productId),
        );

        res.status(200).json({
            success: true,
            message: 'Item removed',
            data: result,
        });
    }) as RequestHandler,

    clearCart: (async (req, res) => {
        const result = await cartService.clearCart(getUserId(req));
        res.status(200).json({
            success: true,
            message: 'Cart cleared',
            data: result,
        });
    }) as RequestHandler,
};
