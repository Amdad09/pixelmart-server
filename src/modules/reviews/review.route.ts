import { Router } from 'express';

import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import { validate } from '../../middlewares/validate.js';

import * as controller from './review.controller.js';
import { createReviewSchema } from './review.validation.js';

const router = Router();

router.get('/product/:productId', controller.getProductReviews);

router.get(
    '/admin/all',
    verifyToken,
    verifyRole('admin'),
    controller.getAllReviews,
);

router.delete(
    '/admin/:id',
    verifyToken,
    verifyRole('admin'),
    controller.deleteReview,
);

router.use(verifyToken, verifyRole('buyer'));

router.get('/my-reviews', controller.getMyReviews);
router.post('/', validate(createReviewSchema), controller.createReview);

export default router;
