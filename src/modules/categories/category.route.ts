import { Router } from 'express';
import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import { validate } from '../../middlewares/validate.js';
import {
    createCategorySchema,
    updateCategorySchema,
    updateCategoryStatusSchema,
} from './category.validation.js';
import * as controller from './category.controller.js';
import {
    uploadSingleImage,
    verifyImageSignature,
} from '../../middlewares/upload.js';


const router = Router();

// Public
router.get('/', controller.getActiveCategories);

// Admin only
router.get(
    '/admin/all',
    verifyToken,
    verifyRole('admin'),
    controller.getAllCategories,
);

router.post(
    '/',
    verifyToken,
    verifyRole('admin'),
    validate(createCategorySchema),
    controller.createCategory,
);

router.post(
    '/upload-image',
    verifyToken,
    verifyRole('admin'),
    uploadSingleImage('image'),
    verifyImageSignature,
    controller.uploadCategoryImage,
);

router.patch(
    '/:id',
    verifyToken,
    verifyRole('admin'),
    validate(updateCategorySchema),
    controller.updateCategory,
);

router.patch(
    '/:id/status',
    verifyToken,
    verifyRole('admin'),
    validate(updateCategoryStatusSchema),
    controller.updateCategoryStatus,
);

export default router;
