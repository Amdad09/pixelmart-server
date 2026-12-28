import type { RequestHandler } from 'express';

import { aiChatSchema } from './ai.validation.js';
import { chatWithShoppingAssistant } from './ai.service.js';
import { ApiError } from '../../utils/ApiError.js';

export const chatWithAssistant: RequestHandler = async (req, res, next) => {
    try {
        const validation = aiChatSchema.safeParse(req.body);

        if (!validation.success) {
            throw new ApiError(
                400,
                validation.error.issues[0]?.message || 'Invalid message',
            );
        }

        const result = await chatWithShoppingAssistant(validation.data.message);

        res.status(200).json({
            success: true,
            message: 'AI response generated successfully',
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
