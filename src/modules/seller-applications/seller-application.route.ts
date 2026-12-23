import { Router } from 'express';
import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import { validate } from '../../middlewares/validate.js';
import {
    createSellerApplicationSchema,
    reviewSellerApplicationSchema,
} from './seller-application.validation.js';
import * as controller from './seller-application.controller.js';

const router = Router();

// Authenticated user
router.get('/me', verifyToken, controller.getMyApplication);

// Buyer submits application
router.post(
    '/',
    verifyToken,
    verifyRole('buyer'),
    validate(createSellerApplicationSchema),
    controller.createApplication,
);

// Admin routes
router.get(
    '/admin/all',
    verifyToken,
    verifyRole('admin'),
    controller.getAllApplications,
);

router.patch(
    '/:id/review',
    verifyToken,
    verifyRole('admin'),
    validate(reviewSellerApplicationSchema),
    controller.reviewApplication,
);

export default router;
