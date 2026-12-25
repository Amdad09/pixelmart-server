import { Router } from 'express';

import {
    createCheckout,
    getMyOrders,
    getMyOrder,
    retryCheckout,
} from './order.controller.js';

import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';

const router = Router();

router.use(verifyToken, verifyRole('buyer'));

router.post('/checkout', createCheckout);
router.get('/my-orders', getMyOrders);
router.post('/:id/retry-payment', retryCheckout);
router.get('/:id', getMyOrder);

export default router;
