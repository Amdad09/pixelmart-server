import type { RequestHandler } from 'express';

import { ApiError } from '../../utils/ApiError.js';
import * as service from './course.service.js';
import {
    lessonParamsSchema,
    updateLessonProgressSchema,
} from './course.validation.js';

export const getLesson: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const parsed = lessonParamsSchema.safeParse({
            id: req.params.id,
            moduleIndex: req.params.moduleIndex,
            lessonIndex: req.params.lessonIndex,
        });

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid lesson information');
        }

        const { id, moduleIndex, lessonIndex } = parsed.data;

        const data = await service.getCourseLesson(id, req.user.id, {
            moduleIndex,
            lessonIndex,
        });

        res.status(200).json({
            success: true,
            message: 'Lesson retrieved successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const getProgress: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const id = req.params.id;

        if (typeof id !== 'string') {
            throw new ApiError(400, 'Invalid course ID');
        }

        const data = await service.getCourseProgress(id, req.user.id);

        res.status(200).json({
            success: true,
            message: 'Course progress retrieved successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const updateProgress: RequestHandler = async (req, res, next) => {
    try {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const id = req.params.id;

        if (typeof id !== 'string') {
            throw new ApiError(400, 'Invalid course ID');
        }

        const parsed = updateLessonProgressSchema.safeParse(req.body);

        if (!parsed.success) {
            throw new ApiError(400, 'Invalid progress information');
        }

        const data = await service.updateCourseProgress(
            id,
            req.user.id,
            parsed.data,
        );

        res.status(200).json({
            success: true,
            message: 'Course progress updated successfully',
            data,
        });
    } catch (error) {
        next(error);
    }
};
